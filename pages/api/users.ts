import { NextApiRequest, NextApiResponse } from 'next';
import dbConnect from '../../lib/mongodb';
import User from '../../models/User';
import { ApiResponse, PaginationParams } from '../../lib/types';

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

    const { verifyToken } = await import('../../lib/jwt');
    const decoded = verifyToken(token);

    if (decoded.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions',
      });
    }

    if (req.method === 'GET') {
      // Get all users with pagination and search
      const {
        page = 1,
        limit = 10,
        sortBy = 'createdAt',
        sortOrder = 'desc',
        search = '',
        role,
        isActive,
      } = req.query as PaginationParams & {
        role?: string;
        isActive?: string;
      };

      const query: any = {};
      
      if (search) {
        query.$or = [
          { firstName: { $regex: search, $options: 'i' } },
          { lastName: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } },
        ];
      }
      
      if (role) {
        query.role = role;
      }
      
      if (isActive !== undefined) {
        query.isActive = isActive === 'true';
      }

      const users = await User.find(query)
        .sort({ [sortBy]: sortOrder === 'asc' ? 1 : -1 })
        .limit(Number(limit) * 1)
        .skip((Number(page) - 1) * Number(limit))
        .select('-password -__v');

      const total = await User.countDocuments(query);

      // Get user statistics
      const stats = await User.aggregate([
        {
          $group: {
            _id: '$role',
            count: { $sum: 1 },
            activeCount: {
              $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] },
            },
          },
        },
      ]);

      const roleStats = stats.reduce((acc: any, stat: any) => {
        acc[stat._id] = {
          total: stat.count,
          active: stat.activeCount,
          inactive: stat.count - stat.activeCount,
        };
        return acc;
      }, {});

      res.status(200).json({
        success: true,
        message: 'Users retrieved successfully',
        data: {
          users,
          pagination: {
            currentPage: Number(page),
            totalPages: Math.ceil(total / Number(limit)),
            totalUsers: total,
            hasNext: Number(page) < Math.ceil(total / Number(limit)),
            hasPrev: Number(page) > 1,
          },
          statistics: {
            totalUsers: total,
            roleDistribution: roleStats,
            activeUsers: Object.values(roleStats).reduce((sum: number, role: any) => sum + role.active, 0),
            inactiveUsers: Object.values(roleStats).reduce((sum: number, role: any) => sum + role.inactive, 0),
          },
        },
      });
    } else if (req.method === 'POST') {
      // Create new user (admin only)
      const { email, password, role, firstName, lastName, phone } = req.body;

      if (!email || !password || !role || !firstName || !lastName) {
        return res.status(400).json({
          success: false,
          message: 'Email, password, role, first name, and last name are required',
        });
      }

      // Check if user already exists
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'User already exists with this email',
        });
      }

      const user = new User({
        email,
        password,
        role,
        firstName,
        lastName,
        phone,
      });

      await user.save();

      res.status(201).json({
        success: true,
        message: 'User created successfully',
        data: {
          user: {
            id: user._id,
            email: user.email,
            role: user.role,
            firstName: user.firstName,
            lastName: user.lastName,
            phone: user.phone,
            isActive: user.isActive,
            createdAt: user.createdAt,
          },
        },
      });
    } else {
      res.status(405).json({
        success: false,
        message: 'Method not allowed',
      });
    }
  } catch (error: any) {
    console.error('Users API error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message,
    });
  }
}
