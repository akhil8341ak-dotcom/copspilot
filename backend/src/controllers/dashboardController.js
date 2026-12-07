const mongoose = require('mongoose');
const Incident = require('../models/Incident');
const Resource = require('../models/Resource');
const Task = require('../models/Task');
const ActivityLog = require('../models/ActivityLog');
const { isAdminRole, isOfficerRole } = require('../middleware/authMiddleware');

// @desc    Get CivicOps Bengaluru dashboard statistics & feeds (scoped by user role)
// @route   GET /api/dashboard
// @access  Private
const getDashboardStats = async (req, res, next) => {
  try {
    // If DB is still connecting/seeding, return immediate initial state
    if (mongoose.connection.readyState !== 1) {
      return res.json({
        kpis: {
          totalIncidents: 0,
          criticalIncidents: 0,
          resourcesAssigned: 0,
          resourcesTotal: 0,
          activeWorkflows: 0,
        },
        distributions: {
          severity: { Critical: 0, High: 0, Moderate: 0, Low: 0 },
          status: { Open: 0, Assigned: 0, InProgress: 0, Resolved: 0 },
        },
        criticalAlerts: [],
        recentActivity: [],
      });
    }

    const isAdmin = isAdminRole(req.user.role);
    const scopeFilter = isAdmin
      ? {}
      : isOfficerRole(req.user.role)
      ? { $or: [{ assignedTo: req.user._id }, { createdBy: req.user._id }] }
      : { createdBy: req.user._id };

    const scopedIds = isAdmin
      ? null
      : (await Incident.find(scopeFilter).select('_id')).map((doc) => doc._id);

    const totalIncidents = await Incident.countDocuments(scopeFilter);
    const criticalIncidents = await Incident.countDocuments({
      ...scopeFilter,
      severity: 'Critical',
      status: { $ne: 'Resolved' },
    });

    const totalResources = await Resource.countDocuments();
    const assignedResources = await Resource.countDocuments({ status: 'Assigned' });

    const taskFilter = isAdmin
      ? { status: { $ne: 'Completed' } }
      : { incidentId: { $in: scopedIds }, status: { $ne: 'Completed' } };
    const activeWorkflows = await Task.countDocuments(taskFilter);

    // Distributions
    const severityCounts = {
      Critical: await Incident.countDocuments({ ...scopeFilter, severity: 'Critical' }),
      High: await Incident.countDocuments({ ...scopeFilter, severity: 'High' }),
      Moderate: await Incident.countDocuments({ ...scopeFilter, severity: 'Moderate' }),
      Low: await Incident.countDocuments({ ...scopeFilter, severity: 'Low' }),
    };

    const statusCounts = {
      Open: await Incident.countDocuments({ ...scopeFilter, status: 'Open' }),
      Assigned: await Incident.countDocuments({
        ...scopeFilter,
        status: 'Open',
        assignedTo: { $ne: null },
      }),
      InProgress: await Incident.countDocuments({ ...scopeFilter, status: 'In Progress' }),
      Resolved: await Incident.countDocuments({ ...scopeFilter, status: 'Resolved' }),
    };

    // Priority Alerts Feed (Active Critical & High Complaints)
    const criticalAlerts = await Incident.find({
      ...scopeFilter,
      severity: { $in: ['Critical', 'High'] },
      status: { $ne: 'Resolved' },
    })
      .populate('assignedTo', 'name email role')
      .sort({ createdAt: -1 })
      .limit(5);

    // Recent Activity Feed
    const activityFilter = isAdmin ? {} : { incidentId: { $in: scopedIds } };
    const recentActivity = await ActivityLog.find(activityFilter)
      .populate('incidentId', 'title severity')
      .sort({ timestamp: -1 })
      .limit(8);

    res.json({
      kpis: {
        totalIncidents,
        criticalIncidents,
        resourcesAssigned: assignedResources,
        resourcesTotal: totalResources,
        activeWorkflows,
      },
      distributions: {
        severity: severityCounts,
        status: statusCounts,
      },
      criticalAlerts,
      recentActivity,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardStats,
};
