import { NextApiRequest, NextApiResponse } from 'next';
import dbConnect from '../../lib/mongodb';
import Course from '../../models/Course';
import Faculty from '../../models/Faculty';
import Room from '../../models/Room';
import Timeslot from '../../models/Timeslot';
import Timetable from '../../models/Timetable';
import { ApiResponse } from '../../lib/types';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ApiResponse>
) {
  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed',
    });
  }

  try {
    await dbConnect();

    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access token required',
      });
    }

    const { verifyToken } = await import('../../lib/jwt');
    const decoded = verifyToken(token);

    if (decoded.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions',
      });
    }

    const { 
      scenarioType, 
      timetableId, 
      changes, 
      semester, 
      year 
    } = req.body;

    if (!scenarioType || !timetableId) {
      return res.status(400).json({
        success: false,
        message: 'Scenario type and timetable ID are required',
      });
    }

    const baseTimetable = await Timetable.findById(timetableId);
    if (!baseTimetable) {
      return res.status(404).json({
        success: false,
        message: 'Base timetable not found',
      });
    }

    let simulationResult: any = {};

    switch (scenarioType) {
      case 'add_course':
        simulationResult = await simulateAddCourse(baseTimetable, changes);
        break;
      
      case 'remove_course':
        simulationResult = await simulateRemoveCourse(baseTimetable, changes);
        break;
      
      case 'change_faculty_availability':
        simulationResult = await simulateFacultyAvailabilityChange(baseTimetable, changes);
        break;
      
      case 'add_faculty':
        simulationResult = await simulateAddFaculty(baseTimetable, changes);
        break;
      
      case 'remove_faculty':
        simulationResult = await simulateRemoveFaculty(baseTimetable, changes);
        break;
      
      case 'change_room_availability':
        simulationResult = await simulateRoomAvailabilityChange(baseTimetable, changes);
        break;
      
      case 'optimize_schedule':
        simulationResult = await simulateOptimizeSchedule(baseTimetable, changes);
        break;
      
      default:
        return res.status(400).json({
          success: false,
          message: 'Invalid scenario type',
        });
    }

    // Save simulation result
    const simulation = {
      scenarioType,
      baseTimetableId: timetableId,
      changes,
      result: simulationResult,
      createdBy: decoded.userId,
      createdAt: new Date(),
    };

    // Store in a simulations collection or add to timetable
    baseTimetable.simulations = baseTimetable.simulations || [];
    baseTimetable.simulations.push(simulation);
    await baseTimetable.save();

    res.status(200).json({
      success: true,
      message: 'Scenario simulation completed',
      data: {
        simulationId: simulation.createdAt.getTime().toString(),
        scenarioType,
        result: simulationResult,
        recommendations: generateRecommendations(simulationResult),
      },
    });
  } catch (error: any) {
    console.error('Scenario simulation error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message,
    });
  }
}

async function simulateAddCourse(baseTimetable: any, changes: any) {
  const { courseId } = changes;
  
  const course = await Course.findById(courseId);
  if (!course) {
    throw new Error('Course not found');
  }

  // Find available faculty for this course
  const availableFaculty = await Faculty.find({
    subjects: course.courseCode,
    isActive: true,
  });

  // Find suitable rooms
  const suitableRooms = await Room.find({
    capacity: { $gte: course.maxStudents },
    type: course.type === 'lab' ? 'lab' : 'lecture',
    isActive: true,
  });

  // Get available timeslots
  const timeslots = await Timeslot.find({ isActive: true });

  const possibleSlots: any[] = [];
  const conflicts: any[] = [];

  // Try to schedule the new course
  const requiredSlots = Math.ceil(course.hoursPerWeek / 2);
  let scheduledSlots = 0;

  for (const facultyMember of availableFaculty) {
    for (const room of suitableRooms) {
      for (const timeslot of timeslots) {
        if (scheduledSlots >= requiredSlots) break;

        // Check faculty availability
        const facultyAvailable = facultyMember.availability.some((av: any) => 
          av.day === timeslot.day &&
          av.startTime <= timeslot.startTime &&
          av.endTime >= timeslot.endTime
        );

        if (!facultyAvailable) continue;

        // Check for conflicts
        const facultyConflict = baseTimetable.slots.some((s: any) =>
          s.facultyId === facultyMember._id &&
          s.day === timeslot.day &&
          s.startTime === timeslot.startTime
        );

        const roomConflict = baseTimetable.slots.some((s: any) =>
          s.roomId === room._id &&
          s.day === timeslot.day &&
          s.startTime === timeslot.startTime
        );

        if (!facultyConflict && !roomConflict) {
          possibleSlots.push({
            courseId: course._id,
            facultyId: facultyMember._id,
            roomId: room._id,
            timeslotId: timeslot._id,
            day: timeslot.day,
            startTime: timeslot.startTime,
            endTime: timeslot.endTime,
            faculty: `${facultyMember.firstName} ${facultyMember.lastName}`,
            room: `${room.roomNumber} (${room.roomName})`,
          });
          scheduledSlots++;
        }
      }
      if (scheduledSlots >= requiredSlots) break;
    }
    if (scheduledSlots >= requiredSlots) break;
  }

  if (scheduledSlots < requiredSlots) {
    conflicts.push({
      type: 'insufficient_slots',
      message: `Only ${scheduledSlots} slots available, but ${requiredSlots} required`,
    });
  }

  return {
    course: {
      id: course._id,
      courseCode: course.courseCode,
      courseName: course.courseName,
      credits: course.credits,
      hoursPerWeek: course.hoursPerWeek,
    },
    possibleSlots,
    scheduledSlots,
    requiredSlots,
    conflicts,
    feasibility: scheduledSlots >= requiredSlots ? 'feasible' : 'not_feasible',
  };
}

async function simulateRemoveCourse(baseTimetable: any, changes: any) {
  const { courseId } = changes;
  
  const affectedSlots = baseTimetable.slots.filter((slot: any) => slot.courseId === courseId);
  const affectedFaculty = [...new Set(affectedSlots.map((slot: any) => slot.facultyId))];
  const affectedRooms = [...new Set(affectedSlots.map((slot: any) => slot.roomId))];

  return {
    courseId,
    affectedSlots: affectedSlots.length,
    affectedFaculty: affectedFaculty.length,
    affectedRooms: affectedRooms.length,
    freedResources: {
      facultyHours: affectedSlots.length * 2, // Assuming 2-hour slots
      roomHours: affectedSlots.length * 2,
    },
    impact: affectedSlots.length > 0 ? 'high' : 'none',
  };
}

async function simulateFacultyAvailabilityChange(baseTimetable: any, changes: any) {
  const { facultyId, newAvailability } = changes;
  
  const affectedSlots = baseTimetable.slots.filter((slot: any) => slot.facultyId === facultyId);
  const conflicts: any[] = [];

  affectedSlots.forEach((slot: any) => {
    const isAvailable = newAvailability.some((av: any) => 
      av.day === slot.day &&
      av.startTime <= slot.startTime &&
      av.endTime >= slot.endTime
    );

    if (!isAvailable) {
      conflicts.push({
        slotId: slot._id,
        day: slot.day,
        startTime: slot.startTime,
        endTime: slot.endTime,
        message: 'Faculty no longer available for this slot',
      });
    }
  });

  return {
    facultyId,
    affectedSlots: affectedSlots.length,
    conflicts,
    impact: conflicts.length > 0 ? 'high' : 'low',
  };
}

async function simulateAddFaculty(baseTimetable: any, changes: any) {
  const { facultyId } = changes;
  
  const faculty = await Faculty.findById(facultyId);
  if (!faculty) {
    throw new Error('Faculty not found');
  }

  // Find courses this faculty can teach
  const availableCourses = await Course.find({
    courseCode: { $in: faculty.subjects },
    isActive: true,
  });

  const potentialSlots: any[] = [];
  const timeslots = await Timeslot.find({ isActive: true });

  for (const course of availableCourses) {
    const courseSlots = baseTimetable.slots.filter((slot: any) => slot.courseId === course._id);
    const currentFacultyHours = courseSlots.length * 2;
    const requiredHours = course.hoursPerWeek;
    
    if (currentFacultyHours < requiredHours) {
      potentialSlots.push({
        courseId: course._id,
        courseCode: course.courseCode,
        courseName: course.courseName,
        additionalHoursNeeded: requiredHours - currentFacultyHours,
      });
    }
  }

  return {
    faculty: {
      id: faculty._id,
      name: `${faculty.firstName} ${faculty.lastName}`,
      department: faculty.department,
      subjects: faculty.subjects,
    },
    potentialSlots,
    utilizationOpportunity: potentialSlots.length > 0 ? 'high' : 'low',
  };
}

async function simulateRemoveFaculty(baseTimetable: any, changes: any) {
  const { facultyId } = changes;
  
  const affectedSlots = baseTimetable.slots.filter((slot: any) => slot.facultyId === facultyId);
  const affectedCourses = [...new Set(affectedSlots.map((slot: any) => slot.courseId))];

  return {
    facultyId,
    affectedSlots: affectedSlots.length,
    affectedCourses: affectedCourses.length,
    impact: affectedSlots.length > 0 ? 'high' : 'none',
    requiresRescheduling: affectedSlots.length > 0,
  };
}

async function simulateRoomAvailabilityChange(baseTimetable: any, changes: any) {
  const { roomId, newAvailability } = changes;
  
  const affectedSlots = baseTimetable.slots.filter((slot: any) => slot.roomId === roomId);
  const conflicts: any[] = [];

  affectedSlots.forEach((slot: any) => {
    const isAvailable = newAvailability.some((av: any) => 
      av.day === slot.day &&
      av.startTime <= slot.startTime &&
      av.endTime >= slot.endTime
    );

    if (!isAvailable) {
      conflicts.push({
        slotId: slot._id,
        day: slot.day,
        startTime: slot.startTime,
        endTime: slot.endTime,
        message: 'Room no longer available for this slot',
      });
    }
  });

  return {
    roomId,
    affectedSlots: affectedSlots.length,
    conflicts,
    impact: conflicts.length > 0 ? 'high' : 'low',
  };
}

async function simulateOptimizeSchedule(baseTimetable: any, changes: any) {
  const { optimizationType } = changes;
  
  let optimizationResult: any = {};

  switch (optimizationType) {
    case 'faculty_load_balancing':
      optimizationResult = await optimizeFacultyLoadBalancing(baseTimetable);
      break;
    
    case 'room_utilization':
      optimizationResult = await optimizeRoomUtilization(baseTimetable);
      break;
    
    case 'minimize_gaps':
      optimizationResult = await optimizeMinimizeGaps(baseTimetable);
      break;
    
    default:
      optimizationResult = await optimizeGeneral(baseTimetable);
  }

  return optimizationResult;
}

async function optimizeFacultyLoadBalancing(baseTimetable: any) {
  const facultyLoads: { [key: string]: number } = {};
  
  baseTimetable.slots.forEach((slot: any) => {
    if (!facultyLoads[slot.facultyId]) {
      facultyLoads[slot.facultyId] = 0;
    }
    facultyLoads[slot.facultyId] += 2; // Assuming 2-hour slots
  });

  const loads = Object.values(facultyLoads);
  const avgLoad = loads.reduce((sum, load) => sum + load, 0) / loads.length;
  const maxLoad = Math.max(...loads);
  const minLoad = Math.min(...loads);

  return {
    optimizationType: 'faculty_load_balancing',
    currentState: {
      averageLoad: avgLoad,
      maxLoad,
      minLoad,
      loadVariance: maxLoad - minLoad,
    },
    recommendations: [
      maxLoad - minLoad > 10 ? 'Consider redistributing slots to balance faculty workload' : 'Faculty load is well balanced',
    ],
  };
}

async function optimizeRoomUtilization(baseTimetable: any) {
  const roomUtilization: { [key: string]: number } = {};
  
  baseTimetable.slots.forEach((slot: any) => {
    if (!roomUtilization[slot.roomId]) {
      roomUtilization[slot.roomId] = 0;
    }
    roomUtilization[slot.roomId] += 2; // Assuming 2-hour slots
  });

  const utilizations = Object.values(roomUtilization);
  const avgUtilization = utilizations.reduce((sum, util) => sum + util, 0) / utilizations.length;

  return {
    optimizationType: 'room_utilization',
    currentState: {
      averageUtilization: avgUtilization,
      totalRooms: Object.keys(roomUtilization).length,
    },
    recommendations: [
      avgUtilization < 20 ? 'Consider consolidating underutilized rooms' : 'Room utilization is optimal',
    ],
  };
}

async function optimizeMinimizeGaps(baseTimetable: any) {
  const gaps: any[] = [];
  
  // Group slots by day and faculty
  const dailySlots: { [key: string]: any[] } = {};
  
  baseTimetable.slots.forEach((slot: any) => {
    const key = `${slot.day}_${slot.facultyId}`;
    if (!dailySlots[key]) {
      dailySlots[key] = [];
    }
    dailySlots[key].push(slot);
  });

  // Find gaps in schedules
  Object.entries(dailySlots).forEach(([key, slots]) => {
    slots.sort((a, b) => a.startTime.localeCompare(b.startTime));
    
    for (let i = 0; i < slots.length - 1; i++) {
      const currentEnd = slots[i].endTime;
      const nextStart = slots[i + 1].startTime;
      
      if (currentEnd !== nextStart) {
        gaps.push({
          day: slots[i].day,
          facultyId: slots[i].facultyId,
          gapStart: currentEnd,
          gapEnd: nextStart,
        });
      }
    }
  });

  return {
    optimizationType: 'minimize_gaps',
    currentState: {
      totalGaps: gaps.length,
      averageGapSize: gaps.length > 0 ? gaps.length / Object.keys(dailySlots).length : 0,
    },
    recommendations: [
      gaps.length > 5 ? 'Consider rescheduling to minimize gaps in faculty schedules' : 'Schedule gaps are minimal',
    ],
  };
}

async function optimizeGeneral(baseTimetable: any) {
  return {
    optimizationType: 'general',
    currentState: {
      totalSlots: baseTimetable.slots.length,
      conflicts: baseTimetable.conflicts.length,
    },
    recommendations: [
      'Consider running specific optimization scenarios for better results',
    ],
  };
}

function generateRecommendations(result: any): string[] {
  const recommendations: string[] = [];

  if (result.conflicts && result.conflicts.length > 0) {
    recommendations.push(`Resolve ${result.conflicts.length} conflicts before implementing changes`);
  }

  if (result.feasibility === 'not_feasible') {
    recommendations.push('Consider alternative scheduling options or resource allocation');
  }

  if (result.impact === 'high') {
    recommendations.push('High impact change - plan implementation carefully');
  }

  if (result.utilizationOpportunity === 'high') {
    recommendations.push('Good opportunity to improve resource utilization');
  }

  return recommendations;
}

