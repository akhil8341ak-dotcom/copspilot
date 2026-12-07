let GoogleGenerativeAI;
try {
  const genAiModule = require('@google/generative-ai');
  GoogleGenerativeAI = genAiModule.GoogleGenerativeAI;
} catch (e) {
  console.log('Note: @google/generative-ai module optional load.');
}

/**
 * Clean potential markdown syntax from JSON string
 */
function cleanJsonString(str) {
  if (!str) return '';
  let cleaned = str.trim();
  cleaned = cleaned.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  return cleaned;
}

const CIVIC_CATEGORIES = [
  'Potholes/Road Damage',
  'Garbage Overflow',
  'Water Leakage',
  'Streetlight Failure',
  'Drainage Problems',
];

function normalizeCivicCategory(rawCategory = '', fallbackType = '') {
  const candidate = `${rawCategory} ${fallbackType}`.toLowerCase();
  if (candidate.includes('pothole') || candidate.includes('road') || candidate.includes('asphalt')) {
    return 'Potholes/Road Damage';
  }
  if (candidate.includes('garbage') || candidate.includes('waste') || candidate.includes('trash')) {
    return 'Garbage Overflow';
  }
  if (candidate.includes('water') || candidate.includes('pipe') || candidate.includes('leak')) {
    return 'Water Leakage';
  }
  if (candidate.includes('streetlight') || candidate.includes('light') || candidate.includes('lamp')) {
    return 'Streetlight Failure';
  }
  if (candidate.includes('drain') || candidate.includes('sewage') || candidate.includes('flood') || candidate.includes('waterlog')) {
    return 'Drainage Problems';
  }
  return CIVIC_CATEGORIES.includes(fallbackType) ? fallbackType : 'Potholes/Road Damage';
}

/**
 * Dynamic local fallback data generator based on Bengaluru civic category/title/description
 */
function getFallbackData(title = '', description = '', type = '') {
  const text = `${title} ${description} ${type}`.toLowerCase();
  const category = normalizeCivicCategory(text, type);

  if (category === 'Drainage Problems') {
    return {
      category: 'Drainage Problems',
      severity: text.includes('flood') || text.includes('overflow') || text.includes('submerged') ? 'Critical' : 'High',
      priority: 'High',
      summary: 'Stormwater drainage blockage causing waterlogging and traffic disruption in Bengaluru corridor.',
      impact: 'Severe commuter delays, two-wheeler skidding hazards, and potential inundation of adjacent properties.',
      recommendedAction: '1. Dispatch BBMP Stormwater Drain Unit with desilting jetting machine.\n2. Clear choked roadside grates and divert standing water.\n3. Coordinate with Bengaluru Traffic Police for temporary lane diversion.',
      requiredResources: ['BBMP Stormwater Drain Unit', 'Mobile Civic Inspection Van'],
      assignedTeam: 'BBMP Stormwater Drain Unit',
      estimatedResponseTime: '45 minutes',
      reasoning: 'Active waterlogging and drain overflow pose immediate commuter safety and public health risks.'
    };
  } else if (category === 'Water Leakage') {
    return {
      category: 'Water Leakage',
      severity: text.includes('burst') || text.includes('main') ? 'High' : 'Moderate',
      priority: 'High',
      summary: 'Potable water pipeline leakage causing continuous water loss and road surface erosion.',
      impact: 'Substantial treated water wastage, low pressure in nearby wards, and pavement weakening.',
      recommendedAction: '1. Alert BWSSB Water Maintenance Team to isolate the affected valve.\n2. Deploy leak-repair crew to seal or replace damaged joint.\n3. Inspect surrounding roadbed for undermining.',
      requiredResources: ['BWSSB Water Maintenance Team', 'BBMP Road Repair Crew'],
      assignedTeam: 'BWSSB Water Maintenance Team',
      estimatedResponseTime: '60 minutes',
      reasoning: 'BWSSB valve isolation and pipeline repair are required to prevent water wastage and road damage.'
    };
  } else if (category === 'Garbage Overflow') {
    return {
      category: 'Garbage Overflow',
      severity: text.includes('blocked') || text.includes('hazard') ? 'High' : 'Moderate',
      priority: 'Medium',
      summary: 'Uncollected solid waste accumulation overflowing from civic collection point.',
      impact: 'Foul odor, vector-borne disease risk, and footpath obstruction for pedestrians.',
      recommendedAction: '1. Dispatch SWM Waste Clearance Unit and compactor vehicle.\n2. Clear segregated waste and sanitize surrounding pavement.\n3. Update ward collection schedule to prevent recurrence.',
      requiredResources: ['SWM Waste Clearance Unit'],
      assignedTeam: 'SWM Waste Clearance Unit',
      estimatedResponseTime: '2 hours',
      reasoning: 'Sanitation clearance and disinfection are needed to restore public hygiene.'
    };
  } else if (category === 'Streetlight Failure') {
    return {
      category: 'Streetlight Failure',
      severity: text.includes('junction') || text.includes('highway') || text.includes('main') ? 'High' : 'Moderate',
      priority: 'Medium',
      summary: 'Multiple civic streetlights non-functional along pedestrian and vehicular stretch.',
      impact: 'Reduced night-time visibility increasing accident and pedestrian safety risks.',
      recommendedAction: '1. Dispatch BESCOM Streetlight Squad with insulated aerial ladder.\n2. Inspect feeder pillar, timer switch, and damaged LED luminaires.\n3. Restore illumination and verify automated dusk-to-dawn relay.',
      requiredResources: ['BESCOM Streetlight Squad'],
      assignedTeam: 'BESCOM Streetlight Squad',
      estimatedResponseTime: '3 hours',
      reasoning: 'Electrical inspection and luminaire replacement required to ensure night-time safety.'
    };
  }

  return {
    category: 'Potholes/Road Damage',
    severity: text.includes('accident') || text.includes('deep') || text.includes('arterial') ? 'High' : 'Moderate',
    priority: 'High',
    summary: 'Road surface deterioration and pothole formation affecting Bengaluru traffic flow.',
    impact: 'Vehicular damage, sudden braking hazards for two-wheelers, and peak-hour bottlenecking.',
    recommendedAction: '1. Place reflective safety barricades around damaged road patch.\n2. Dispatch BBMP Road Repair Crew with cold-mix/hot-mix asphalt.\n3. Compact surface and verify smooth traffic movement.',
    requiredResources: ['BBMP Road Repair Crew', 'Mobile Civic Inspection Van'],
    assignedTeam: 'BBMP Road Repair Crew',
    estimatedResponseTime: '4 hours',
    reasoning: 'Road damage on active Bengaluru streets requires prompt barricading and patching.'
  };
}

/**
 * Analyze a civic complaint report using Gemini AI
 */
async function analyzeIncidentWithGemini({ title, description, location, type }) {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    console.warn('⚠️ GEMINI_API_KEY missing. Using CivicOps Bengaluru fallback AI engine.');
    return getFallbackData(title, description, type);
  }

  try {
    if (GoogleGenerativeAI) {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: 'gemini-3.5-flash' });

      const prompt = `You are an expert AI Civic Issue Triage Assistant for CivicOps Bengaluru (BBMP / BWSSB / BESCOM civic operations).
Analyze the following Bengaluru civic complaint and generate a structured resolution plan in valid JSON format.

Complaint Title: ${title}
Description: ${description}
Location / Ward: ${location}
Selected Category: ${type}

Respond STRICTLY with a valid JSON object matching this schema:
{
  "category": "String (MUST be one of: Potholes/Road Damage, Garbage Overflow, Water Leakage, Streetlight Failure, Drainage Problems)",
  "severity": "String (Critical | High | Moderate | Low)",
  "priority": "String (High | Medium | Low)",
  "summary": "Concise 1-2 sentence executive summary of the civic issue",
  "impact": "Description of public safety risks, commuter impact, and civic consequences",
  "recommendedAction": "Immediate step-by-step municipal action plan",
  "requiredResources": ["Array of specific municipal crew/equipment types needed"],
  "assignedTeam": "Name of primary Bengaluru civic team to dispatch (e.g., BBMP Road Repair Crew, BWSSB Water Maintenance Team, BESCOM Streetlight Squad, SWM Waste Clearance Unit, BBMP Stormwater Drain Unit)",
  "estimatedResponseTime": "Estimated arrival/resolution time (e.g., 45 minutes)",
  "reasoning": "Brief justification for the assessment"
}

Do not include any markdown backticks or extra text outside the valid JSON string.`;

      const result = await model.generateContent(prompt);
      const responseText = result.response.text();
      const cleaned = cleanJsonString(responseText);
      const parsed = JSON.parse(cleaned);

      return {
        category: normalizeCivicCategory(parsed.category, type),
        severity: parsed.severity || 'Moderate',
        priority: parsed.priority || 'Medium',
        summary: parsed.summary || 'Civic complaint reported and analyzed.',
        impact: parsed.impact || 'Under active municipal monitoring.',
        recommendedAction: parsed.recommendedAction || 'Deploy ward field inspection officer.',
        requiredResources: Array.isArray(parsed.requiredResources) ? parsed.requiredResources : ['BBMP Road Repair Crew'],
        assignedTeam: parsed.assignedTeam || 'BBMP Civic Response Team',
        estimatedResponseTime: parsed.estimatedResponseTime || '1 hour',
        reasoning: parsed.reasoning || 'Standard Bengaluru civic triage applied.'
      };
    }
  } catch (error) {
    console.error('❌ Gemini API Analysis error:', error.message);
    console.log('🔄 Engaging CivicOps Bengaluru Fallback AI assessment algorithm...');
  }

  return getFallbackData(title, description, type);
}

/**
 * Generate Civic Resolution Briefing Report
 */
async function generateOperationalReport(incident, resources = [], tasks = []) {
  const apiKey = process.env.GEMINI_API_KEY;

  if (apiKey && GoogleGenerativeAI) {
    try {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: 'gemini-3.5-flash' });

      const prompt = `You are the CivicOps Bengaluru Municipal Operations Coordinator. Generate a crisp, executive civic resolution report in Markdown for the following civic complaint:

Title: ${incident.title}
Severity: ${incident.severity}
Status: ${incident.status}
Location / Ward: ${incident.location}
Civic Category: ${incident.category}
Summary: ${incident.summary}
Public Impact: ${incident.impact}
Recommended Action: ${incident.recommendedAction}
Assigned Team: ${incident.assignedTeam}
Estimated Resolution Time: ${incident.estimatedResponseTime}

Tasks Count: ${tasks.length}
Assigned Resources: ${resources.map(r => r.name).join(', ') || 'None'}

Format the output cleanly using standard markdown headers (## Executive Briefing, ## Public & Civic Impact, ## Deployed Municipal Assets, ## Immediate Field Directives). Keep it professional and focused on Bengaluru civic resolution.`;

      const result = await model.generateContent(prompt);
      const text = result.response.text();
      if (text) return text;
    } catch (err) {
      console.error('❌ Gemini Civic Report generation error:', err.message);
    }
  }

  // Local Markdown Report Fallback Generator
  return `# 🏛️ CIVICOPS BENGALURU — RESOLUTION BRIEFING REPORT

**Report ID:** BLR-CMP-${incident._id ? incident._id.toString().slice(-6).toUpperCase() : '99821'}  
**Timestamp:** ${new Date().toISOString().replace('T', ' ').slice(0, 19)} UTC  
**Jurisdiction:** Bengaluru Municipal Civic Operations  

---

## 📌 Executive Briefing
- **Complaint Title:** ${incident.title}
- **Location / Ward:** ${incident.location}
- **Civic Category:** ${incident.category || 'Potholes/Road Damage'}
- **Severity Index:** **${incident.severity.toUpperCase()}**
- **Current Lifecycle Status:** \`${incident.status.toUpperCase()}\`

> **Executive Summary:**  
> ${incident.summary || incident.description}

---

## ⚠️ Public & Civic Impact Analysis
${incident.impact || 'Local commuters and residents are impacted. Active municipal inspection and field resolution initiated.'}

---

## 🚜 Deployed Municipal Assets & Field Crew
- **Primary Assigned Team:** \`${incident.assignedTeam || 'BBMP Civic Response Team'}\`
- **Target Response Window:** \`${incident.estimatedResponseTime || '1 hour'}\`
- **Assigned Resources:**  
${resources.length > 0 ? resources.map(r => `  - **${r.name}** (${r.type} - Status: *${r.status}*)`).join('\n') : '  - **BBMP Field Crew** (Municipal Unit - Status: *Assigned*)'}

---

## 📋 Immediate Field Directives
${incident.recommendedAction || '1. Dispatch ward field officer for site verification.\n2. Deploy municipal crew and safety barricades.\n3. Update complaint status upon resolution.'}

---
*Report generated automatically by CivicOps Bengaluru Decision Support System.*`;
}

module.exports = {
  analyzeIncidentWithGemini,
  generateOperationalReport,
};
