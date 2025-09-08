import { NextApiRequest, NextApiResponse } from 'next';
import dbConnect from '../../lib/mongodb';
import Timetable from '../../models/Timetable';
import { ApiResponse, PaginationParams } from '../../lib/types';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ApiResponse>
) {
  if (req.method !== 'GET') {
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

    const {
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      search = '',
      scenarioType,
      timetableId,
    } = req.query as PaginationParams & {
      scenarioType?: string;
      timetableId?: string;
    };

    // Build aggregation pipeline
    const pipeline: any[] = [];

    // Match timetables that have simulations
    pipeline.push({
      $match: {
        simulations: { $exists: true, $ne: [] },
        ...(timetableId ? { _id: timetableId } : {}),
      },
    });

    // Unwind simulations array
    pipeline.push({
      $unwind: '$simulations',
    });

    // Add search filter
    if (search) {
      pipeline.push({
        $match: {
          $or: [
            { 'simulations.scenarioType': { $regex: search, $options: 'i' } },
            { name: { $regex: search, $options: 'i' } },
          ],
        },
      });
    }

    // Add scenario type filter
    if (scenarioType) {
      pipeline.push({
        $match: {
          'simulations.scenarioType': scenarioType,
        },
      });
    }

    // Add sorting
    const sortField = sortBy === 'createdAt' ? 'simulations.createdAt' : `simulations.${sortBy}`;
    pipeline.push({
      $sort: { [sortField]: sortOrder === 'asc' ? 1 : -1 },
    });

    // Add pagination
    pipeline.push(
      { $skip: (Number(page) - 1) * Number(limit) },
      { $limit: Number(limit) }
    );

    // Project the required fields
    pipeline.push({
      $project: {
        simulationId: { $toString: '$simulations.createdAt' },
        timetableId: '$_id',
        timetableName: '$name',
        semester: '$semester',
        year: '$year',
        scenarioType: '$simulations.scenarioType',
        changes: '$simulations.changes',
        result: '$simulations.result',
        createdBy: '$simulations.createdBy',
        createdAt: '$simulations.createdAt',
        status: {
          $cond: {
            if: { $gt: [{ $size: { $ifNull: ['$simulations.result.conflicts', []] } }, 0] },
            then: 'has_conflicts',
            else: 'success',
          },
        },
      },
    });

    // Get total count for pagination
    const countPipeline = [...pipeline];
    countPipeline.splice(-2); // Remove skip and limit
    countPipeline.push({ $count: 'total' });

    const [simulations, countResult] = await Promise.all([
      Timetable.aggregate(pipeline),
      Timetable.aggregate(countPipeline),
    ]);

    const total = countResult[0]?.total || 0;

    // Get summary statistics
    const statsPipeline = [
      {
        $match: {
          simulations: { $exists: true, $ne: [] },
        },
      },
      {
        $unwind: '$simulations',
      },
      {
        $group: {
          _id: '$simulations.scenarioType',
          count: { $sum: 1 },
          avgConflicts: {
            $avg: { $size: { $ifNull: ['$simulations.result.conflicts', []] } },
          },
        },
      },
    ];

    const statistics = await Timetable.aggregate(statsPipeline);

    res.status(200).json({
      success: true,
      message: 'Simulation scenarios retrieved successfully',
      data: {
        simulations,
        pagination: {
          currentPage: Number(page),
          totalPages: Math.ceil(total / Number(limit)),
          totalSimulations: total,
          hasNext: Number(page) < Math.ceil(total / Number(limit)),
          hasPrev: Number(page) > 1,
        },
        statistics,
        summary: {
          totalScenarios: total,
          scenarioTypes: statistics.map((stat: any) => ({
            type: stat._id,
            count: stat.count,
            avgConflicts: Math.round(stat.avgConflicts * 100) / 100,
          })),
        },
      },
    });
  } catch (error: any) {
    console.error('Scenarios API error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message,
    });
  }
}
