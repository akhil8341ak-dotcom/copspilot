const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Resource = require('../models/Resource');
const Incident = require('../models/Incident');
const Task = require('../models/Task');
const ActivityLog = require('../models/ActivityLog');

async function seedData() {
  try {
    console.log('🌱 Verifying CivicOps Bengaluru seed data...');
    const hashedPassword = await bcrypt.hash('password123', 10);

    let adminUser = await User.findOne({ email: 'admin@civicops.in' });
    if (!adminUser) {
      adminUser = await User.create({
        name: 'Ananya Rao (BBMP Admin)',
        email: 'admin@civicops.in',
        password: hashedPassword,
        role: 'Administrator',
      });
    }

    let officerUser = await User.findOne({ email: 'officer@civicops.in' });
    if (!officerUser) {
      officerUser = await User.create({
        name: 'Vikram Gowda (Ward Officer)',
        email: 'officer@civicops.in',
        password: hashedPassword,
        role: 'Officer',
      });
    }

    let citizenUser = await User.findOne({ email: 'citizen@civicops.in' });
    if (!citizenUser) {
      citizenUser = await User.create({
        name: 'Karthik Nair (Resident)',
        email: 'citizen@civicops.in',
        password: hashedPassword,
        role: 'Citizen',
      });
    }

    console.log('✅ CivicOps Bengaluru users ready: admin@civicops.in, officer@civicops.in, citizen@civicops.in');

    const resourceCount = await Resource.countDocuments();
    if (resourceCount === 0) {
      console.log('🌱 Seeding Bengaluru municipal response units...');
      await Resource.insertMany([
        { name: 'BBMP Road Repair Crew', type: 'Road Maintenance', status: 'Available' },
        { name: 'SWM Waste Clearance Unit', type: 'Sanitation', status: 'Available' },
        { name: 'BWSSB Water Maintenance Team', type: 'Water Supply', status: 'Available' },
        { name: 'BESCOM Streetlight Squad', type: 'Electrical', status: 'Available' },
        { name: 'BBMP Stormwater Drain Unit', type: 'Drainage', status: 'Available' },
        { name: 'Mobile Civic Inspection Van', type: 'Inspection', status: 'Maintenance' },
      ]);
      console.log('✅ 6 Bengaluru municipal units seeded.');
    }

    const incidentCount = await Incident.countDocuments();
    if (incidentCount === 0 && citizenUser && officerUser) {
      console.log('🌱 Seeding initial Bengaluru civic complaints...');

      // Complaint 1: Critical Drainage (In Progress, Assigned to Officer)
      const inc1 = await Incident.create({
        title: 'Severe Stormwater Drain Overflow on Outer Ring Road',
        description: 'Blocked stormwater culvert near Ecospace has caused knee-deep waterlogging across two service lanes during evening peak traffic.',
        location: 'Bellandur - Outer Ring Road (Ecospace Junction)',
        type: 'Drainage Problems',
        category: 'Drainage Problems',
        severity: 'Critical',
        priority: 'High',
        summary: 'Choked stormwater drain causing severe waterlogging and major traffic bottleneck along Outer Ring Road.',
        impact: 'High risk of two-wheeler skidding, stalled buses, and flooding of adjacent pedestrian pathways.',
        recommendedAction: '1. Dispatch BBMP Stormwater Drain Unit with desilting jetting truck.\n2. Clear culvert silt and open emergency runoff channel.',
        requiredResources: ['BBMP Stormwater Drain Unit'],
        assignedTeam: 'BBMP Stormwater Drain Unit',
        estimatedResponseTime: '35 minutes',
        status: 'In Progress',
        createdBy: citizenUser._id,
        assignedTo: officerUser._id,
      });

      await Task.create({
        incidentId: inc1._id,
        title: 'Desilt Bellandur Culvert & Clear Waterlogging',
        assignedTeam: 'BBMP Stormwater Drain Unit',
        status: 'In Progress',
        priority: 'High',
      });

      await ActivityLog.create({
        incidentId: inc1._id,
        action: 'AI Triage & Dispatch Complete',
        description: 'Classified as Critical Drainage Problems. Assigned to Officer Vikram Gowda and BBMP Stormwater Drain Unit.',
      });

      // Complaint 2: High Potholes/Road Damage (Assigned to Officer, status Open)
      const inc2 = await Incident.create({
        title: 'Deep Pothole Cluster Near 100 Feet Road Signal',
        description: 'Multiple water-filled potholes have formed after overnight rain near the 12th Main junction, slowing down morning commuters.',
        location: 'Indiranagar - 100 Feet Road, 12th Main',
        type: 'Potholes/Road Damage',
        category: 'Potholes/Road Damage',
        severity: 'High',
        priority: 'High',
        summary: 'Dangerous pothole cluster near Indiranagar 12th Main intersection creating braking hazards.',
        impact: 'Risk of tyre blowouts, two-wheeler falls, and heavy congestion on 100 Feet Road.',
        recommendedAction: '1. Barricade damaged carriageway.\n2. Deploy BBMP Road Repair Crew for cold-mix asphalt patching.',
        requiredResources: ['BBMP Road Repair Crew'],
        assignedTeam: 'BBMP Road Repair Crew',
        estimatedResponseTime: '2 hours',
        status: 'Open',
        createdBy: citizenUser._id,
        assignedTo: officerUser._id,
      });

      await Task.create({
        incidentId: inc2._id,
        title: 'Patch Potholes at Indiranagar 12th Main',
        assignedTeam: 'BBMP Road Repair Crew',
        status: 'Pending',
        priority: 'High',
      });

      await ActivityLog.create({
        incidentId: inc2._id,
        action: 'Officer Assigned',
        description: 'Complaint assigned to Ward Officer Vikram Gowda for BBMP Road Repair Crew dispatch.',
      });

      // Complaint 3: Streetlight Failure (Submitted / Unassigned, status Open)
      const inc3 = await Incident.create({
        title: 'Non-Functional Streetlights Along 80 Feet Road',
        description: 'Six consecutive LED streetlights near the Koramangala indoor stadium stretch have been dark for two nights.',
        location: 'Koramangala 4th Block - 80 Feet Road',
        type: 'Streetlight Failure',
        category: 'Streetlight Failure',
        severity: 'Moderate',
        priority: 'Medium',
        summary: 'Stretch of six streetlights out near Koramangala 4th Block reducing night-time pedestrian visibility.',
        impact: 'Poor illumination on busy pedestrian crossing and parking zone after 6:30 PM.',
        recommendedAction: '1. Dispatch BESCOM Streetlight Squad to check feeder pillar timer and MCB.\n2. Replace faulty LED drivers.',
        requiredResources: ['BESCOM Streetlight Squad'],
        assignedTeam: 'BESCOM Streetlight Squad',
        estimatedResponseTime: '3 hours',
        status: 'Open',
        createdBy: citizenUser._id,
        assignedTo: null,
      });

      await Task.create({
        incidentId: inc3._id,
        title: 'Inspect Koramangala Feeder Pillar & Restore Streetlights',
        assignedTeam: 'BESCOM Streetlight Squad',
        status: 'Pending',
        priority: 'Medium',
      });

      await ActivityLog.create({
        incidentId: inc3._id,
        action: 'Complaint Submitted',
        description: 'Citizen complaint logged for Koramangala 4th Block streetlight outage. Awaiting officer assignment.',
      });

      // Complaint 4: Water Leakage (Resolved)
      const inc4 = await Incident.create({
        title: 'Main Water Pipeline Leak Near Hope Farm Signal',
        description: 'Continuous pressurized water leak from roadside distribution main flooded footpath near Whitefield Main Road.',
        location: 'Whitefield - Hope Farm Junction',
        type: 'Water Leakage',
        category: 'Water Leakage',
        severity: 'High',
        priority: 'High',
        summary: 'Distribution main joint leak repaired by BWSSB maintenance crew.',
        impact: 'Pipeline pressure restored and footpath cleared for pedestrian use.',
        recommendedAction: 'Leak sealed and road edge inspected.',
        requiredResources: ['BWSSB Water Maintenance Team'],
        assignedTeam: 'BWSSB Water Maintenance Team',
        estimatedResponseTime: 'Resolved',
        status: 'Resolved',
        createdBy: citizenUser._id,
        assignedTo: officerUser._id,
      });

      await Task.create({
        incidentId: inc4._id,
        title: 'Isolate Valve & Seal BWSSB Pipeline Joint',
        assignedTeam: 'BWSSB Water Maintenance Team',
        status: 'Completed',
        priority: 'High',
        completedAt: new Date(),
      });

      await ActivityLog.create({
        incidentId: inc4._id,
        action: 'Complaint Resolved',
        description: 'Hope Farm water pipeline leak repaired and verified. Resources released to Available.',
      });

      console.log('✅ 4 Initial Bengaluru civic complaints seeded.');
    }
  } catch (error) {
    console.error('❌ Error during data seeding:', error);
  }
}

module.exports = seedData;
