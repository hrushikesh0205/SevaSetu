import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Quote, ChevronLeft, ChevronRight } from 'lucide-react';

const testimonials = [
  {
    id: 1,
    content: "SevaSetu completely transformed how our NGO organizes events. The platform handles all the heavy lifting, allowing us to focus entirely on the community.",
    author: "Ananya Sharma",
    role: "Director, GreenEarth Foundation",
    avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=250&auto=format&fit=crop"
  },
  {
    id: 2,
    content: "I always wanted to give back but didn't know where to start. This platform helped me discover local volunteer opportunities easily and track my impact.",
    author: "Rahul Verma",
    role: "Regular Volunteer",
    avatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?q=80&w=250&auto=format&fit=crop"
  },
  {
    id: 3,
    content: "The certificate tracking and automated hours logging made verifying community service hours for my college applications completely effortless.",
    author: "Sneha Patel",
    role: "Student Volunteer",
    avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?q=80&w=250&auto=format&fit=crop"
  }
];

const TestimonialSlider = () => {
  const [index, setIndex] = useState(0);

  const next = () => setIndex((prev) => (prev + 1) % testimonials.length);
  const prev = () => setIndex((prev) => (prev - 1 + testimonials.length) % testimonials.length);

  return (
    <section className="py-24 sm:py-32 px-4 sm:px-6 bg-slate-50 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-emerald-100/50 rounded-full blur-[100px] pointer-events-none" />
      
      <div className="max-w-4xl mx-auto relative z-10 text-center">
        <h2 className="text-3xl sm:text-5xl font-black text-slate-900 mb-16">
          Impact <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-500">Stories</span>
        </h2>

        <div className="relative bg-white shadow-xl border border-emerald-100 rounded-3xl p-8 sm:p-14 md:px-24">
          <Quote className="w-12 h-12 text-emerald-100 absolute top-8 left-8" />
          <Quote className="w-12 h-12 text-emerald-100 absolute bottom-8 right-8 rotate-180" />
          
          <AnimatePresence mode="wait">
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.4 }}
              className="flex flex-col items-center"
            >
              <p className="text-xl sm:text-2xl text-slate-700 font-medium leading-relaxed mb-10 relative z-10 italic">
                "{testimonials[index].content}"
              </p>
              
              <div className="flex flex-col items-center">
                <img 
                  src={testimonials[index].avatar} 
                  alt={testimonials[index].author}
                  className="w-16 h-16 rounded-full object-cover border-2 border-emerald-500 mb-4"
                />
                <h4 className="text-slate-900 font-bold text-lg">{testimonials[index].author}</h4>
                <p className="text-emerald-700 text-sm font-medium">{testimonials[index].role}</p>
              </div>
            </motion.div>
          </AnimatePresence>

          <button 
            onClick={prev}
            className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1/2 bg-white p-3 rounded-full text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800 transition-colors border border-emerald-100 shadow-xl"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          
          <button 
            onClick={next}
            className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 bg-white p-3 rounded-full text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800 transition-colors border border-emerald-100 shadow-xl"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>
      </div>
    </section>
  );
};

export default TestimonialSlider;
