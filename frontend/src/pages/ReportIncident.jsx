import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../services/api';
import {
  AlertTriangle,
  Zap,
  MapPin,
  FileText,
  Layers,
  Sparkles,
  Bot,
  CheckCircle2,
  ArrowRight,
  Shield,
} from 'lucide-react';

const ReportIncident = () => {
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [type, setType] = useState('Potholes/Road Damage');
  const [submitting, setSubmitting] = useState(false);
  const [processingStep, setProcessingStep] = useState('');

  // Auto-fill Bengaluru civic demo complaint
  const handleAutoFillBengaluru = () => {
    setTitle('Waterlogging and Blocked Drain at Silk Board Service Road');
    setDescription('Heavy evening rain caused stormwater drain overflow near Silk Board bus bay. Knee-deep water is blocking two lanes and causing severe traffic congestion.');
    setLocation('BTM Layout - Silk Board Junction');
    setType('Drainage Problems');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setProcessingStep('Transmitting civic complaint to CivicOps AI...');

    try {
      setTimeout(() => setProcessingStep('Classifying civic issue category and severity...'), 700);
      setTimeout(() => setProcessingStep('Creating municipal field task and reserving civic unit...'), 1400);

      const res = await API.post('/incidents', {
        title,
        description,
        location,
        type,
      });

      setTimeout(() => {
        navigate(`/incidents/${res.data._id}`);
      }, 2000);
    } catch (err) {
      console.error('Failed to submit civic complaint:', err);
      alert(err.response?.data?.message || 'Error submitting civic complaint. Please check server connection.');
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 relative">
      {/* Top Header */}
      <div className="border-b border-slate-800/60 pb-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2 font-mono">
              REPORT CIVIC COMPLAINT
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Submit a Bengaluru civic infrastructure issue for automated triage, assignment, and resolution tracking
            </p>
          </div>

          {/* Quick Bengaluru Demo Auto-fill Button */}
          <button
            type="button"
            onClick={handleAutoFillBengaluru}
            className="px-3.5 py-2 rounded-xl bg-amber-950/80 hover:bg-amber-900 border border-amber-800/80 text-amber-300 text-xs font-bold transition-all shadow-lg shadow-amber-500/10 flex items-center gap-1.5 self-start sm:self-auto"
          >
            <Zap className="w-4 h-4 text-amber-400" />
            Auto-Fill Bengaluru Demo
          </button>
        </div>
      </div>

      {/* Main Civic Complaint Intake Form */}
      <div className="glass-panel p-8 rounded-3xl border border-slate-800 shadow-2xl">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Complaint Title */}
          <div>
            <label className="block text-xs font-mono font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Civic Complaint Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Deep Potholes on 100 Feet Road Indiranagar"
              className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-500 font-mono transition-all"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Location */}
            <div>
              <label className="block text-xs font-mono font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Bengaluru Ward / Location *
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-500" />
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Indiranagar - 12th Main"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-500 font-mono transition-all"
                />
              </div>
            </div>

            {/* Category */}
            <div>
              <label className="block text-xs font-mono font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Civic Issue Category
              </label>
              <div className="relative">
                <Layers className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-500" />
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-cyan-500 font-mono transition-all"
                >
                  <option value="Potholes/Road Damage">Potholes/Road Damage</option>
                  <option value="Garbage Overflow">Garbage Overflow</option>
                  <option value="Water Leakage">Water Leakage</option>
                  <option value="Streetlight Failure">Streetlight Failure</option>
                  <option value="Drainage Problems">Drainage Problems</option>
                </select>
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-mono font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Civic Issue Description *
            </label>
            <textarea
              required
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the civic issue in detail (exact landmark, severity, traffic/pedestrian impact, duration)..."
              className="w-full bg-slate-900 border border-slate-800 rounded-xl p-4 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-500 transition-all font-sans leading-relaxed"
            />
            <p className="text-[11px] text-slate-500 mt-1 font-mono">
              💡 CivicOps AI will classify severity, assign the matching municipal crew, and generate resolution steps.
            </p>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-bold py-3.5 px-6 rounded-xl shadow-xl shadow-cyan-500/25 transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4 text-cyan-300" />
            Submit Civic Complaint
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>

      {/* Processing Overlay Modal */}
      {submitting && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex flex-col items-center justify-center p-4">
          <div className="glass-panel p-8 max-w-md w-full rounded-3xl border border-cyan-500/50 text-center space-y-6 shadow-2xl glow-cyan relative overflow-hidden">
            <div className="relative inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-cyan-950 border border-cyan-500/80 shadow-lg shadow-cyan-500/30">
              <Bot className="w-10 h-10 text-cyan-400 animate-bounce" />
            </div>

            <div className="space-y-2">
              <h3 className="text-lg font-black text-white font-mono tracking-wide">
                CIVICOPS AI ENGINE PARSING
              </h3>
              <p className="text-xs text-cyan-400 font-mono animate-pulse font-semibold">
                {processingStep}
              </p>
            </div>

            <div className="space-y-2 text-left text-xs font-mono text-slate-400 pt-2 border-t border-slate-800">
              <div className="flex items-center gap-2 text-emerald-400">
                <CheckCircle2 className="w-4 h-4" />
                <span>Civic Complaint Recorded</span>
              </div>
              <div className="flex items-center gap-2 text-cyan-300">
                <Shield className="w-4 h-4 animate-spin" />
                <span>Civic Triage Analyzer Active</span>
              </div>
              <div className="flex items-center gap-2 text-slate-500">
                <Layers className="w-4 h-4" />
                <span>Municipal Crew Reservation Pending</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReportIncident;
