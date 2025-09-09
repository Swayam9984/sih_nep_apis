import { NextApiRequest, NextApiResponse } from 'next';
import dbConnect from '../../../lib/mongodb';
import Timeslot from '../../../models/Timeslot';
import { ApiResponse } from '../../../lib/types';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ApiResponse>
) {
  try {
    await dbConnect();

    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access token required',
      });
    }

    const { verifyToken } = await import('../../../lib/jwt');
    const decoded = verifyToken(token);

    const { id } = req.query;

    if (req.method === 'GET') {
      // Get timeslot by ID
      const timeslot = await Timeslot.findById(id);
      if (!timeslot) {
        return res.status(404).json({
          success: false,
          message: 'Timeslot not found',
        });
      }

      res.status(200).json({
        success: true,
        message: 'Timeslot retrieved successfully',
        data: { timeslot },
      });
    } else if (req.method === 'PUT') {
      // Update timeslot
      if (decoded.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Insufficient permissions',
        });
      }

      const timeslot = await Timeslot.findByIdAndUpdate(
        id,
        req.body,
        { new: true, runValidators: true }
      );

      if (!timeslot) {
        return res.status(404).json({
          success: false,
          message: 'Timeslot not found',
        });
      }

      res.status(200).json({
        success: true,
        message: 'Timeslot updated successfully',
        data: { timeslot },
      });
    } else if (req.method === 'DELETE') {
      // Delete timeslot
      if (decoded.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Insufficient permissions',
        });
      }

      const timeslot = await Timeslot.findByIdAndDelete(id);
      if (!timeslot) {
        return res.status(404).json({
          success: false,
          message: 'Timeslot not found',
        });
      }

      res.status(200).json({
        success: true,
        message: 'Timeslot deleted successfully',
      });
    } else {
      res.status(405).json({
        success: false,
        message: 'Method not allowed',
      });
    }
  } catch (error: any) {
    console.error('Timeslot API error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message,
    });
  }
}

