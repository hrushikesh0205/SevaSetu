import React, { useState, useEffect, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { Canvas } from '@react-three/fiber';
import {
  Calendar, Users, Award, MapPin, TrendingUp, Play,
  Sparkles, ArrowRight, ShieldCheck, Heart, Globe2, Gift, BarChart3,
  Search, CheckCircle2, Trophy, ArrowUpRight, ChevronDown
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { getPlatformStats, getEvents } from '../../services/eventService';
import { formatEventDateRange } from '../../utils/constants';
import StatSkeleton from '../../components/ui/StatSkeleton';
import NetworkNodesBackground from '../../components/ui/NetworkNodesBackground';
import VolunteerCarousel from '../../components/ui/VolunteerCarousel';
import TestimonialSlider from '../../components/ui/TestimonialSlider';

const LandingPage = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [trendingEvents, setTrendingEvents] = useState([]);
  const [trendingLoading, setTrendingLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getPlatformStats()
      .then((data) => { if (!cancelled && data) setStats(data); })
      .finally(() => { if (!cancelled) setStatsLoading(false); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    getEvents()
      .then((list) => {
        if (!cancelled && Array.isArray(list)) {
          setTrendingEvents(list.filter((e) => e.trending).slice(0, 3));
        }
      })
      .finally(() => { if (!cancelled) setTrendingLoading(false); });
    return () => { cancelled = true; };
  }, []);

  return (
    <main className="relative w-full min-h-screen overflow-x-hidden bg-white text-slate-800">

      {/* ═══════════════ HERO ═══════════════ */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-15">
        {/* Mobile Background Fallback */}
        <div className="absolute inset-0 md:hidden bg-[url('/img/volunteer1.jpg')] bg-cover bg-center" />

        {/* Desktop Video Background */}
        <video
          autoPlay
          loop
          muted
          playsInline
          className="hidden md:block absolute inset-0 w-full h-full object-cover"
        >
          <source src="/videos/hero_video.mp4" type="video/mp4" />
        </video>

        {/* Dark Video Overlay & Gradients for text readability */}
        <div className="absolute inset-0 bg-slate-900/60 transition-all z-0" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-emerald-950/40 to-slate-900/80 pointer-events-none z-0" />

        {/* R3F Canvas for the Interactive Background */}
        <div className="absolute inset-0 z-0 pointer-events-none opacity-40 mix-blend-screen">
          <Canvas camera={{ position: [0, 0, 10], fov: 45 }}>
            <Suspense fallback={null}>
              <NetworkNodesBackground count={60} />
            </Suspense>
          </Canvas>
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 sm:py-32 flex flex-col items-center text-center mt-12 sm:mt-16 text-white">

          {/* <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/20 text-emerald-50 text-sm font-semibold tracking-wide backdrop-blur-md mb-8 animate-[fade-in-up_1s_ease-out] shadow-sm">
            <Sparkles className="w-4 h-4 text-emerald-300" />
            Join the movement for social good
          </div> */}

          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-sans font-extrabold leading-tight sm:leading-tight md:leading-tight lg:leading-tight mb-6 tracking-tight drop-shadow-lg max-w-5xl mx-auto">
            Empowering Communities <br className="hidden lg:block" />
            Through <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 to-teal-300">Volunteering</span>
          </h1>

          <p className="text-base sm:text-lg md:text-xl text-slate-100 leading-relaxed max-w-2xl mx-auto mb-10 font-medium tracking-wide drop-shadow-md">
            SevaSetu connects passionate volunteers with NGOs to create meaningful social impact. Discover opportunities, participate in community events, and help build a better society.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6 w-full sm:w-auto">
            <Link
              to="/events"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 bg-emerald-600 text-white font-bold rounded-full hover:bg-emerald-500 transition-all shadow-lg shadow-emerald-500/30 hover:shadow-xl hover:-translate-y-0.5"
            >
              Explore Events
              <ArrowRight className="w-5 h-5" />
            </Link>

            <Link
              to="/create-event"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 bg-white/10 backdrop-blur-md hover:bg-white/20 text-white font-bold rounded-full border border-white/30 transition-all shadow-sm"
            >
              Host an Event
            </Link>
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-12 left-0 w-full z-20 flex flex-col items-center justify-center animate-bounce opacity-80 cursor-pointer" onClick={() => window.scrollTo({ top: window.innerHeight, behavior: 'smooth' })}>
          <span className="text-xs font-semibold text-white/80 uppercase tracking-wider mb-2 drop-shadow-md hidden sm:block">Scroll to Explore</span>
          <ChevronDown className="w-6 h-6 text-emerald-400 drop-shadow-md" />
        </div>
      </section>

      {/* ═══════════════ CAROUSEL ═══════════════ */}
      <VolunteerCarousel />

      {/* ═══════════════ HOW IT WORKS ═══════════════ */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 relative bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-5xl font-black text-slate-900 mb-4">
              How SevaSetu <span className="text-emerald-600">Works</span>
            </h2>
            <p className="text-slate-600 max-w-2xl mx-auto text-lg">
              A simplified workflow designed to align passion with purpose seamlessly.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 relative">
            {/* Connecting line for desktop */}
            {/* <div className="hidden md:block absolute top-1/2 left-0 w-full h-0.5 bg-gradient-to-r from-transparent via-emerald-200 to-transparent -translate-y-1/2 z-0" /> */}

            {WORKFLOW_STEPS.map((step, i) => (
              <div key={i} className="relative z-10 flex flex-col items-center text-center">
                <div className="w-20 h-20 rounded-2xl bg-white border border-emerald-100 flex items-center justify-center text-emerald-600 mb-6 shadow-xl shadow-emerald-50">
                  {step.icon}
                </div>
                <h3 className="text-xl font-bold text-slate-800 mb-3">{step.title}</h3>
                <p className="text-slate-600 text-sm leading-relaxed">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════ TRENDING EVENTS ═══════════════ */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 bg-slate-50 border-y border-slate-200 relative">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-14">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <TrendingUp className="w-6 h-6 text-orange-500" />
                <h2 className="text-3xl sm:text-4xl font-black text-slate-900">Trending Events</h2>
              </div>
              <p className="text-slate-600 text-lg">Join popular initiatives making an immediate impact.</p>
            </div>
            <Link to="/events" className="text-emerald-600 hover:text-emerald-700 font-semibold flex items-center gap-2 group">
              View All Events <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {trendingLoading ? (
              <div className="col-span-full text-center py-16 text-slate-500">Loading events...</div>
            ) : trendingEvents.length > 0 ? (
              trendingEvents.map((event) => (
                <div key={event.id || event._id} className="group bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-300 hover:shadow-[0_8px_30px_rgb(16,185,129,0.12)] hover:border-emerald-200 hover:-translate-y-1 flex flex-col">
                  <div className="relative h-56 w-full overflow-hidden">
                    <img
                      src={event.bannerImage || 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?q=80&w=600&auto=format&fit=crop'}
                      alt={event.title}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 to-transparent opacity-60" />
                    <div className="absolute top-4 left-4 px-3 py-1 bg-white/95 text-orange-600 text-xs font-bold uppercase tracking-wider rounded-md shadow-sm border border-orange-100 flex items-center gap-1.5 backdrop-blur-sm">
                      <TrendingUp className="w-3 h-3" /> Trending
                    </div>
                  </div>
                  <div className="p-6 flex-1 flex flex-col">
                    <h3 className="font-bold text-xl text-slate-800 mb-2 line-clamp-1 group-hover:text-emerald-700 transition-colors">
                      {event.title}
                    </h3>
                    <p className="text-slate-600 text-sm mb-5 line-clamp-2 flex-1">
                      {event.description || 'Join this amazing initiative and help us create a positive impact in the community.'}
                    </p>
                    <div className="space-y-3 pt-4 border-t border-slate-100 mb-6">
                      <div className="flex items-center text-sm font-medium text-slate-600">
                        <MapPin className="w-4 h-4 mr-3 text-emerald-600" />
                        {event.location || 'Multiple Locations'}
                      </div>
                      <div className="flex items-center justify-between text-sm font-medium text-slate-600">
                        <div className="flex items-center">
                          <Calendar className="w-4 h-4 mr-3 text-emerald-600" />
                          {formatEventDateRange(event.date, event.endDate)}
                        </div>
                        <div className="flex items-center text-slate-500">
                          <Users className="w-4 h-4 mr-1.5" />
                          {event.registeredVolunteers?.length || 0}
                        </div>
                      </div>
                    </div>
                    <Link
                      to={`/events/${event.id ?? event._id}`}
                      className="w-full py-3 px-4 bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white font-semibold rounded-xl text-center transition-colors duration-300"
                    >
                      View Details
                    </Link>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full py-16 text-center text-slate-500 bg-white border border-slate-200 rounded-2xl shadow-sm">
                No active missions detected on the network.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ═══════════════ IMPACT STATS ═══════════════ */}
      <section id="impact" className="py-16 sm:py-20 relative z-10 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-5xl font-black text-slate-900 mb-4">
              Our <span className="text-emerald-600">Impact</span>
            </h2>
            <p className="text-slate-600 max-w-2xl mx-auto text-lg">
              Measurable differences made by our dedicated community.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
            {statsLoading ? (
              [1, 2, 3, 4].map((i) => <StatSkeleton key={i} />)
            ) : (
              <>
                <StatCard icon={<Users className="w-6 h-6" />} value={stats?.totalVolunteers ?? 1250} label="Volunteers Registered" delay="0ms" />
                <StatCard icon={<Calendar className="w-6 h-6" />} value={stats?.totalEvents ?? 340} label="Events Hosted" delay="100ms" />
                <StatCard icon={<ShieldCheck className="w-6 h-6" />} value={stats?.ngosCount ?? 45} label="NGOs Participating" delay="200ms" />
                <StatCard icon={<Award className="w-6 h-6" />} value={stats?.totalAttendanceMarked ?? 8500} label="Community Hours" delay="300ms" />
              </>
            )}
          </div>
        </div>
      </section>

      {/* ═══════════════ BENEFITS SECTION ═══════════════ */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 bg-slate-50 border-y border-slate-200">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-5xl font-black text-slate-900 mb-4">
              Why Choose <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-500">SevaSetu?</span>
            </h2>
            <p className="text-slate-600 max-w-2xl mx-auto text-lg">
              A comprehensive platform built specifically for the needs of both volunteers and organizations.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8 md:gap-12">
            {/* For Volunteers */}
            <div className="bg-white border border-emerald-100 rounded-3xl p-8 sm:p-12 shadow-xl shadow-emerald-50">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center mb-8">
                <Heart className="w-8 h-8" />
              </div>
              <h3 className="text-3xl font-bold text-slate-800 mb-6">For Volunteers</h3>
              <ul className="space-y-5">
                {[
                  "Discover localized, meaningful volunteering opportunities.",
                  "Gain hands-on experience and build professional skills.",
                  "Earn verifiable certificates and track community hours.",
                  "Connect with inspiring individuals and NGOs."
                ].map((benefit, i) => (
                  <li key={i} className="flex items-start text-slate-600">
                    <CheckCircle2 className="w-6 h-6 text-emerald-500 mr-4 shrink-0" />
                    <span className="leading-relaxed">{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* For NGOs */}
            <div className="bg-white border border-teal-100 rounded-3xl p-8 sm:p-12 shadow-xl shadow-teal-50 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-12 opacity-5 pointer-events-none">
                <Globe2 className="w-64 h-64 text-teal-600" />
              </div>
              <div className="relative z-10">
                <div className="w-16 h-16 rounded-2xl bg-teal-50 border border-teal-100 text-teal-600 flex items-center justify-center mb-8">
                  <ShieldCheck className="w-8 h-8" />
                </div>
                <h3 className="text-3xl font-bold text-slate-800 mb-6">For NGOs</h3>
                <ul className="space-y-5">
                  {[
                    "Effortless volunteer management and event coordination.",
                    "Automated attendance tracking via QR codes and geolocation.",
                    "Analytics dashboard for reporting and impact measurement.",
                    "Reach a broader, highly motivated audience."
                  ].map((benefit, i) => (
                    <li key={i} className="flex items-start text-slate-600">
                      <CheckCircle2 className="w-6 h-6 text-teal-500 mr-4 shrink-0" />
                      <span className="leading-relaxed">{benefit}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════ TESTIMONIALS ═══════════════ */}
      <TestimonialSlider />

      {/* ═══════════════ CTA BANNER ═══════════════ */}
      <section className="py-24 px-4 sm:px-6 bg-white">
        <div className="max-w-5xl mx-auto bg-gradient-to-br from-emerald-600 to-teal-700 rounded-[2.5rem] px-8 sm:px-16 py-20 text-center relative overflow-hidden shadow-2xl shadow-emerald-200">
          {/* Decorative shapes */}
          <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
            <div className="absolute -top-24 -right-24 w-96 h-96 bg-white/20 rounded-full blur-3xl mix-blend-overlay" />
            <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-teal-300/30 rounded-full blur-3xl mix-blend-overlay" />
          </div>

          <div className="relative z-10">
            <h2 className="text-4xl sm:text-5xl font-black text-white mb-6 leading-tight">
              Ready to Make a <br className="hidden sm:block" />
              Lasting Difference?
            </h2>
            <p className="text-emerald-50 text-xl max-w-2xl mx-auto mb-10 opacity-90">
              Join thousands of volunteers and NGOs creating real-world impact every single day.
            </p>
            <div className="flex flex-wrap justify-center gap-5">
              <Link
                to="/events"
                className="px-8 py-4 bg-white text-emerald-700 font-bold text-lg rounded-xl shadow-xl hover:shadow-2xl hover:scale-105 transition-all duration-300"
              >
                Start Volunteering Today
              </Link>
              <Link
                to="/create-event"
                className="px-8 py-4 border-2 border-white/40 bg-white/10 backdrop-blur-sm text-white font-bold text-lg rounded-xl hover:bg-white/20 hover:border-white/60 transition-all duration-300"
              >
                Create Your First Event
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};

/* ═══════════════ STAT CARD ═══════════════ */
function StatCard({ icon, value, label, delay }) {
  // Safe parsing for stat value formatting
  const parseValue = (val) => {
    if (typeof val === 'number') return val;
    const parsed = parseInt(val, 10);
    return isNaN(parsed) ? 0 : parsed;
  };

  return (
    <div
      className="relative bg-white border border-emerald-100 rounded-2xl p-6 sm:p-8 text-center flex flex-col items-center justify-center hover:border-emerald-300 hover:bg-emerald-50/50 transition-all duration-500 group shadow-lg shadow-emerald-500/5"
      style={{ animationDelay: delay }}
    >
      <div className="absolute inset-0 bg-gradient-to-b from-emerald-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-2xl pointer-events-none" />
      <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-5 group-hover:scale-110 group-hover:text-emerald-700 transition-all shadow-sm border border-emerald-100">
        {icon}
      </div>
      <div className="text-4xl sm:text-5xl font-black text-slate-800 mb-3 tracking-tight">
        {value}
        <span className="text-emerald-500 font-bold ml-1">+</span>
      </div>
      <div className="text-sm font-bold tracking-wider uppercase text-slate-500 group-hover:text-emerald-700 transition-colors">
        {label}
      </div>
    </div>
  );
}

/* ═══════════════ WORKFLOW DATA ═══════════════ */
const WORKFLOW_STEPS = [
  {
    title: 'Discover Events',
    description: "Browse localized opportunities tailored to your interests and causes.",
    icon: <Search className="w-8 h-8" />,
  },
  {
    title: 'Register',
    description: "Sign up seamlessly for opportunities and get automated event updates.",
    icon: <CheckCircle2 className="w-8 h-8" />,
  },
  {
    title: 'Participate',
    description: "Scan QR codes at venues for secure, geolocation-verified attendance.",
    icon: <MapPin className="w-8 h-8" />,
  },
  {
    title: 'Track Impact',
    description: "Earn recognizable certificates and visualize your community hours.",
    icon: <Trophy className="w-8 h-8" />,
  },
];

export default LandingPage;
