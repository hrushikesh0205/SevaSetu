import { useEffect, useRef, useState } from "react";
import { TiLocationArrow } from "react-icons/ti";
import Button from "./Button";

const Hero = () => {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const containerRef = useRef(null);

  const handleMouseMove = (e) => {
    if (!containerRef.current) return;

    const { clientX, clientY } = e;
    const { innerWidth, innerHeight } = window;

    const x = (clientX / innerWidth) - 0.5;
    const y = (clientY / innerHeight) - 0.5;

    setMousePos({ x, y });
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      className="relative h-dvh w-screen overflow-hidden bg-black"
    >
      {/* Layer 1: Background - World Map */}
      <div
        className="absolute inset-0 z-0 transition-transform duration-700 ease-out"
        style={{
          backgroundImage: 'url("/img/world_map.jpg")',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          filter: 'blur(2px) brightness(0.7)',
          transform: `translate(${mousePos.x * 20}px, ${mousePos.y * 20}px) scale(1.1)`,
        }}
      />

      {/* Hero Content (Headline) */}
      <div className="relative z-20 flex h-full flex-col justify-start px-5 pt-32 sm:px-10 pointer-events-none ">
        <div className="max-w-4xl">
          <h1 className="special-font hero-heading text-blue-100 mix-blend-difference">
            SE<b>R</b>VE <br /> H<b>U</b>M<b>A</b>N<b>I</b>TY
          </h1>

          <p className="mb-5 mt-5 max-w-72 font-robert-regular text-blue-100 mix-blend-difference">
            Empower Lives. Elevate Communities. <br />
            Be the Change You Wish to See.
          </p>

          <div className="pointer-events-auto">
            <a href="/events">
              <Button
                id="explore-opportunities"
                title="Explore Opportunities"
                leftIcon={<TiLocationArrow />}
                containerClass="bg-yellow-300 flex-center gap-1"
              />
            </a>
          </div>
        </div>
      </div>

      {/* Layer 2: Foreground - Hands */}
      <div
        className="absolute -bottom-12 left-0 right-0 z-30 transition-transform duration-500 ease-out pointer-events-none"
        style={{
          transform: `translate(${mousePos.x * -40}px, ${mousePos.y * -20}px) scale(1.05)`,
          transformOrigin: "bottom center"
        }}
      >
        <img
          src="/img/mountain.png"
          alt="Raised hands"
          className="w-screen h-25 object-contain drop-shadow-[0_20px_50px_rgba(0,0,0,0.8)]"
        />
      </div>

      {/* Decorative Branding */}
      <h1 className="special-font hero-heading absolute bottom-5 right-5 z-40 text-blue-100 pointer-events-none">
        S<b>E</b>V<b>A</b>SETU
      </h1>
    </div>
  );
};

export default Hero;
