import PropTypes from "prop-types";
import { useRef, useState } from "react";
import { TiLocationArrow } from "react-icons/ti";

export const BentoTilt = ({ children, className = "" }) => {
  const [transformStyle, setTransformStyle] = useState("");
  const itemRef = useRef(null);

  const handleMouseMove = (event) => {
    if (!itemRef.current) return;

    const { left, top, width, height } =
      itemRef.current.getBoundingClientRect();

    const relativeX = (event.clientX - left) / width;
    const relativeY = (event.clientY - top) / height;

    const tiltX = (relativeY - 0.5) * 5;
    const tiltY = (relativeX - 0.5) * -5;

    const newTransform = `perspective(700px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) scale3d(0.98, 0.98, 0.98)`;
    setTransformStyle(newTransform);
  };

  const handleMouseLeave = () => {
    setTransformStyle("");
  };

  return (
    <div
      ref={itemRef}
      className={className}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ transform: transformStyle }}
    >
      {children}
    </div>
  );
};

const BentoCard = ({ src, title, description }) => {
  return (
    <div className="relative size-full">
      <video
        src={src}
        loop
        muted
        autoPlay
        className="absolute top-0 left-0 object-cover object-center size-full"
      />
      {/* Overlay for legibility */}
      <div className="absolute inset-0 bg-gradient-to-br from-black/50 via-transparent to-transparent opacity-60 pointer-events-none" />

      <div className="relative z-10 flex flex-col justify-between p-5 size-full text-blue-50">
        <div>
          <h1 className="bento-title special-font drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">{title}</h1>
          {description && (
            <p className="mt-3 text-sm max-w-64 md:text-base drop-shadow-md">{description}</p>
          )}
        </div>
      </div>
    </div>
  );
};

const Features = () => {
  return (
    <section className="bg-white pb-52">
      <div className="container px-3 mx-auto md:px-10">
        <div className="px-5 py-32">
          <p className="text-lg font-circular-web text-black-50">
            EMPATHY IS YOUR GREATEST STRENGTH.
          </p>
          <p className="max-w-md text-lg opacity-70 font-circular-web text-black-50">
            More than just volunteering, you’ll join a community of dedicated
            individuals armed with passion and purpose, creating lasting impact
            for those who need it most.
          </p>
        </div>

        <BentoTilt className="relative w-full overflow-hidden rounded-md border-hsla mb-7 h-96 md:h-[65vh]">
          <BentoCard
            src="videos/volunteer_video1.mp4"
            title={
              <>
                BR<b>I</b>DGE THE G<b>A</b>P
              </>
            }
            description="Participate in community development programs, healthcare camps, and educational drives."
          />
        </BentoTilt>

        <div className="grid h-[135vh] grid-cols-2 grid-rows-3 gap-7">
          <BentoTilt className="row-span-1 bento-tilt_1 md:col-span-1 md:row-span-2">
            <BentoCard
              src="videos/hackathom_video2.mp4"
              title={
                <>
                  IM<b>P</b>ACT W<b>O</b>RLDWIDE
                </>
              }
              description="Immerse yourself in the world of SevaSetu, where every story matters, and each event is an opportunity to uplift lives."
            />
          </BentoTilt>

          <BentoTilt className="row-span-1 bento-tilt_1 ms-32 md:col-span-1 md:ms-0">
            <BentoCard
              src="videos/volunteer_video2.mp4"
              title={
                <>
                  H<b>E</b>RO<b>E</b>S
                </>
              }
              description="Dedicated volunteers and NGOs redefining social service. Master the art of giving, build community-led solutions."
            />
          </BentoTilt>

          <BentoTilt className="bento-tilt_1 me-14 md:col-span-1 md:me-0">
            <BentoCard
              src="videos/volunteer_video3.mp4"
              title={
                <>
                  V<b>O</b>LUNT<b>E</b>ER N<b>O</b>W
                </>
              }
              description="Prove your commitment, earn recognition, and become a champion for change."
            />
          </BentoTilt>

          <BentoTilt className="bento-tilt_2">
            <video
              src="videos/volunteer_video4.mp4"
              loop
              autoPlay
              muted
              className="object-cover object-center size-full"
            />
          </BentoTilt>

          <BentoTilt className="bento-tilt_2">
            <div className="flex flex-col justify-between p-5 size-full bg-green-600">
              <h1 className="text-black bento-title special-font max-w-64">
                m<b>o</b>re co<b>m</b>ing s<b>o</b>on!
              </h1>
              <TiLocationArrow className="m-5 scale-[5] self-end" />
            </div>
          </BentoTilt>
        </div>
      </div>
    </section>
  );
};

BentoTilt.propTypes = {
  children: PropTypes.node.isRequired,
  className: PropTypes.string,
};

BentoCard.propTypes = {
  src: PropTypes.string.isRequired,
  title: PropTypes.node.isRequired,
  description: PropTypes.string,
};

export default Features;
