const Incident = require('../models/Incident');
const Task = require('../models/Task');
const Resource = require('../models/Resource');
const ActivityLog = require('../models/ActivityLog');
const User = require('../models/User');
const { isAdminRole, isOfficerRole } = require('../middleware/authMiddleware');
const { analyzeIncidentWithGemini, generateOperationalReport } = require('../services/geminiService');

const canAccessIncident = (incident, user) => {
  if (!user) return false;
  if (isAdminRole(user.role)) return true;

  const userId = user._id.toString();
  const createdById = incident.createdBy?._id
    ? incident.createdBy._id.toString()
    : incident.createdBy?.toString();
  const assignedToId = incident.assignedTo?._id
    ? incident.assignedTo._id.toString()
    : incident.assignedTo?.toString();

  if (isOfficerRole(user.role)) {
    return assignedToId === userId || createdById === userId;
  }

  return createdById === userId;
};

const canManageIncident = (incident, user) => {
  if (!user) return false;
  if (isAdminRole(user.role)) return true;
  if (isOfficerRole(user.role)) {
    const assignedToId = incident.assignedTo?._id
      ? incident.assignedTo._id.toString()
      : incident.assignedTo?.toString();
    return assignedToId === user._id.toString();
  }
  return false;
};

// @desc    Create a new incident with AI analysis & auto orchestration
// @route   POST /api/incidents
// @access  Private
const createIncident = async (req, res, next) => {
  try {
    const { title, description, location, type } = req.body;

    if (!title || !description || !location) {
      return res.status(400).json({ message: 'Please provide title, description, and location' });
    }

    console.log(`🤖 Triggering Gemini AI analysis for incident: "${title}"...`);

    // 1. AI Analysis
    const aiAnalysis = await analyzeIncidentWithGemini({
      title,
      description,
      location,
      type: type || 'Potholes/Road Damage',
    });

    // 2. Save Incident Document
    const newIncident = new Incident({
      title,
      description,
      location,
      type: type || 'Potholes/Road Damage',
      category: aiAnalysis.category || type || 'Potholes/Road Damage',
      severity: aiAnalysis.severity || 'Moderate',
      priority: aiAnalysis.priority || 'Medium',
      summary: aiAnalysis.summary || '',
      impact: aiAnalysis.impact || '',
      recommendedAction: aiAnalysis.recommendedAction || '',
      requiredResources: aiAnalysis.requiredResources || [],
      assignedTeam: aiAnalysis.assignedTeam || 'BBMP Civic Response Team',
      estimatedResponseTime: aiAnalysis.estimatedResponseTime || '30 minutes',
      status: 'Open',
      createdBy: req.user ? req.user._id : null,
      aiAnalysis: aiAnalysis,
    });

    const savedIncident = await newIncident.save();
    console.log(`✅ Civic complaint saved with ID: ${savedIncident._id}`);

    // 3. Auto-create Task document tied to complaint
    const task = await Task.create({
      incidentId: savedIncident._id,
      title: `Civic Action: ${title}`,
      assignedTeam: savedIncident.assignedTeam,
      status: 'Pending',
      priority: savedIncident.severity === 'Critical' ? 'High' : 'Medium',
    });

    // 4. Auto-reserve matching Available Resources
    const availableResources = await Resource.find({ status: 'Available' });
    let reservedResources = [];

    if (availableResources.length > 0) {
      // Try to match required resources or pick top available ones
      for (const resItem of availableResources) {
        const isMatched = savedIncident.requiredResources.some(
          rReq => rReq.toLowerCase().includes(resItem.name.toLowerCase()) ||
                  rReq.toLowerCase().includes(resItem.type.toLowerCase()) ||
                  resItem.name.toLowerCase().includes(savedIncident.assignedTeam.toLowerCase())
        );

        if (isMatched || reservedResources.length < 2) {
          resItem.status = 'Assigned';
          resItem.assignedIncident = savedIncident._id;
          await resItem.save();
          reservedResources.push(resItem.name);
          if (reservedResources.length >= 2) break;
        }
      }
    }

    // 5. Create ActivityLog entry
    await ActivityLog.create({
      incidentId: savedIncident._id,
      action: 'AI Analysis & Auto-Dispatch Complete',
      description: `AI assessment finalized. Task created for ${savedIncident.assignedTeam}. Resources reserved: [${reservedResources.join(', ') || 'Standard Dispatch'}].`,
    });

    // 6. Return populated response
    res.status(201).json(savedIncident);
  } catch (error) {
    next(error);
  }
};

// @desc    Get civic complaints (scoped by role: Citizen=own, Officer=assigned, Admin=all)
// @route   GET /api/incidents
// @access  Private
const getIncidents = async (req, res, next) => {
  try {
    const { status, severity, search } = req.query;
    const conditions = [];

    if (!isAdminRole(req.user.role)) {
      if (isOfficerRole(req.user.role)) {
        conditions.push({
          $or: [{ assignedTo: req.user._id }, { createdBy: req.user._id }],
        });
      } else {
        conditions.push({ createdBy: req.user._id });
      }
    }

    if (status && status !== 'All') {
      conditions.push({ status });
    }

    if (severity && severity !== 'All') {
      conditions.push({ severity });
    }

    if (search) {
      conditions.push({
        $or: [
          { title: { $regex: search, $options: 'i' } },
          { location: { $regex: search, $options: 'i' } },
          { category: { $regex: search, $options: 'i' } },
        ],
      });
    }

    const filter = conditions.length > 0 ? { $and: conditions } : {};

    const incidents = await Incident.find(filter)
      .populate('createdBy', 'name email role')
      .populate('assignedTo', 'name email role')
      .sort({ createdAt: -1 });

    res.json(incidents);
  } catch (error) {
    next(error);
  }
};

// @desc    Get single complaint details with tasks, activity logs, and assigned resources
// @route   GET /api/incidents/:id
// @access  Private
const getIncidentById = async (req, res, next) => {
  try {
    const incident = await Incident.findById(req.params.id)
      .populate('createdBy', 'name email role')
      .populate('assignedTo', 'name email role');

    if (!incident) {
      return res.status(404).json({ message: 'Civic complaint not found' });
    }

    if (!canAccessIncident(incident, req.user)) {
      return res.status(403).json({ message: 'Forbidden: you do not have access to this complaint' });
    }

    const tasks = await Task.find({ incidentId: incident._id });
    const activityLogs = await ActivityLog.find({ incidentId: incident._id }).sort({ timestamp: -1 });
    const assignedResources = await Resource.find({ assignedIncident: incident._id });

    res.json({
      incident,
      tasks,
      activityLogs,
      assignedResources,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Assign a civic complaint to an Officer (Administrator only)
// @route   PUT /api/incidents/:id/assign
// @access  Private (Administrator only)
const assignIncident = async (req, res, next) => {
  try {
    const { officerId, assignedTeam } = req.body;

    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      return res.status(404).json({ message: 'Civic complaint not found' });
    }

    if (!officerId) {
      incident.assignedTo = null;
      if (assignedTeam) incident.assignedTeam = assignedTeam;
      await incident.save();

      await ActivityLog.create({
        incidentId: incident._id,
        action: 'Assignment Cleared',
        description: `Complaint unassigned by ${req.user.name}.`,
      });

      const updated = await Incident.findById(incident._id)
        .populate('createdBy', 'name email role')
        .populate('assignedTo', 'name email role');
      return res.json({ message: 'Complaint unassigned', incident: updated });
    }

    const officer = await User.findById(officerId).select('-password');
    if (!officer || !isOfficerRole(officer.role)) {
      return res.status(400).json({ message: 'Selected user is not a valid civic officer' });
    }

    incident.assignedTo = officer._id;
    if (assignedTeam) {
      incident.assignedTeam = assignedTeam;
    }
    await incident.save();

    await Task.updateMany(
      { incidentId: incident._id, status: 'Pending' },
      { assignedTeam: incident.assignedTeam }
    );

    await ActivityLog.create({
      incidentId: incident._id,
      action: 'Officer Assigned',
      description: `Complaint assigned to ${officer.name} (${officer.email}) by ${req.user.name}.`,
    });

    const updated = await Incident.findById(incident._id)
      .populate('createdBy', 'name email role')
      .populate('assignedTo', 'name email role');

    res.json({ message: 'Complaint assigned successfully', incident: updated });
  } catch (error) {
    next(error);
  }
};

// @desc    Update complaint status (Open -> In Progress -> Resolved)
// @route   PUT /api/incidents/:id/status
// @access  Private (Administrator or assigned Officer)
const updateIncidentStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    if (!['Open', 'In Progress', 'Resolved'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status value' });
    }

    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      return res.status(404).json({ message: 'Civic complaint not found' });
    }

    if (!canManageIncident(incident, req.user)) {
      return res.status(403).json({
        message: 'Forbidden: only Administrators or the assigned Officer can update complaint status',
      });
    }

    const oldStatus = incident.status;
    incident.status = status;
    await incident.save();

    // If resolved, update tasks and release resources
    if (status === 'Resolved') {
      await Task.updateMany(
        { incidentId: incident._id },
        { status: 'Completed', completedAt: new Date() }
      );

      await Resource.updateMany(
        { assignedIncident: incident._id },
        { status: 'Available', assignedIncident: null }
      );
    } else if (status === 'In Progress') {
      await Task.updateMany(
        { incidentId: incident._id, status: 'Pending' },
        { status: 'In Progress' }
      );
    }

    // Log Activity
    await ActivityLog.create({
      incidentId: incident._id,
      action: 'Status Update',
      description: `Complaint status changed from "${oldStatus}" to "${status}" by ${req.user ? req.user.name : 'System'}.`,
    });

    res.json({ message: 'Status updated successfully', incident });
  } catch (error) {
    next(error);
  }
};

// @desc    Generate Situational Resolution Report using Gemini
// @route   POST /api/incidents/:id/report
// @access  Private (Administrator or assigned Officer)
const generateReport = async (req, res, next) => {
  try {
    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      return res.status(404).json({ message: 'Civic complaint not found' });
    }

    if (!canManageIncident(incident, req.user)) {
      return res.status(403).json({
        message: 'Forbidden: only Administrators or the assigned Officer can generate resolution reports',
      });
    }

    const tasks = await Task.find({ incidentId: incident._id });
    const assignedResources = await Resource.find({ assignedIncident: incident._id });

    console.log(`📄 Generating AI Command Report for incident: ${incident.title}...`);

    const reportText = await generateOperationalReport(incident, assignedResources, tasks);

    incident.aiReport = reportText;
    await incident.save();

    await ActivityLog.create({
      incidentId: incident._id,
      action: 'Command Report Generated',
      description: `AI Operational Situational Briefing generated for executive review.`,
    });

    res.json({
      report: reportText,
      incident,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createIncident,
  getIncidents,
  getIncidentById,
  assignIncident,
  updateIncidentStatus,
  generateReport,
};
