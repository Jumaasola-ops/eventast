"use client";
import { useState } from "react";

interface CardProps {
  title: string;
  content: string | string[];
  icon?: string;
  className?: string;
}

function Card({ title, content, icon, className = "" }: CardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  
  const toggleExpanded = () => {
    setIsExpanded(!isExpanded);
  };

  return (
    <div className={`bg-white rounded-xl shadow-lg p-4 sm:p-6 hover:shadow-xl transition-all duration-300 ${className}`}>
      <div className="flex items-start justify-between mb-3 sm:mb-4">
        <h3 className="text-lg sm:text-xl font-bold text-gray-800">{title}</h3>
        {icon && <span className="text-xl sm:text-2xl">{icon}</span>}
      </div>
      
      <div className="text-gray-600 text-sm sm:text-base">
        {Array.isArray(content) ? (
          <div>
            {content.slice(0, isExpanded ? content.length : 2).map((item, index) => (
              <div key={index} className="mb-2 flex items-start">
                <span className="text-emerald-500 mr-2">•</span>
                <span>{item}</span>
              </div>
            ))}
            {content.length > 2 && (
              <button
                onClick={toggleExpanded}
                className="text-emerald-600 hover:text-emerald-700 font-medium text-sm mt-2"
              >
                {isExpanded ? "Show less" : `Show ${content.length - 2} more`}
              </button>
            )}
          </div>
        ) : (
          <p className="leading-relaxed">{content}</p>
        )}
      </div>
    </div>
  );
}

export default function AboutCards() {
  return (
    <section className="py-8 sm:py-12 lg:py-16 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8 sm:mb-12 lg:mb-16">
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mb-3 sm:mb-4">
            About EventAST
          </h2>
          <p className="text-lg sm:text-xl text-gray-600 max-w-3xl mx-auto px-4">
            Connecting people through unforgettable experiences, one event at a time.
          </p>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 mb-8 sm:mb-12 lg:mb-16">
          {/* Our Story */}
          <Card
            title="Our Story"
            content="The idea for EventAST was born from a simple observation: while the world is full of incredible events, discovering them and booking seamlessly often feels overwhelming. Scattered information, unreliable ticketing, and limited global access inspired us to create one central hub where event seekers and organizers can connect effortlessly. Today, we are more than just an event marketplace. We are a community that bridges cultures, passions, and people, turning ordinary days into extraordinary memories."
            icon="📖"
            className="lg:col-span-2"
          />

          {/* Mission & Vision */}
          <Card
            title="Our Mission"
            content="To empower people everywhere to discover, book, and enjoy unforgettable experiences, while helping organizers connect with audiences and grow their events globally."
            icon="🎯"
          />

          <Card
            title="Our Vision"
            content="A world where every event is accessible, every organizer has a platform, and every attendee has the chance to live their passion no matter where they are."
            icon="🌟"
          />
        </div>

        {/* What We Offer */}
        <div className="mb-8 sm:mb-12 lg:mb-16">
          <h3 className="text-2xl sm:text-3xl font-bold text-gray-900 text-center mb-8 sm:mb-12">
            What We Offer
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            <Card
              title="Global Event Discovery"
              content="Explore events happening across continents or right in your neighborhood."
              icon="🌍"
            />
            <Card
              title="Smart Recommendations"
              content="Personalized suggestions tailored to your interests, past bookings, and location."
              icon="🤖"
            />
            <Card
              title="Seamless Booking"
              content="Secure and fast ticket purchasing with multiple safe payment options."
              icon="🎫"
            />
            <Card
              title="Organizer Tools"
              content="End-to-end solutions for event creators, including ticketing, promotion, analytics, and attendee management."
              icon="🛠️"
            />
            <Card
              title="All Event Types"
              content="Concerts, sports, conferences, art shows, religious gatherings, food festivals, nightlife, charity events, and more."
              icon="🎭"
            />
            <Card
              title="Mobile and Web Access"
              content="Discover and book events anytime, anywhere, across devices."
              icon="📱"
            />
          </div>
        </div>

        {/* Why Choose Us */}
        <div className="mb-8 sm:mb-12 lg:mb-16">
          <h3 className="text-2xl sm:text-3xl font-bold text-gray-900 text-center mb-8 sm:mb-12">
            Why Choose Us?
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            <Card
              title="Trust and Security"
              content="Verified events and protected payments give you peace of mind."
              icon="🔒"
            />
            <Card
              title="Diversity and Inclusion"
              content="From global headliners to hidden gems, every event has a place here."
              icon="🌈"
            />
            <Card
              title="Community First"
              content="We connect people through shared passions and unforgettable experiences."
              icon="🤝"
            />
            <Card
              title="Innovation"
              content="Constantly evolving with cutting-edge features to improve discovery, booking, and engagement."
              icon="💡"
            />
          </div>
        </div>

        {/* For Event Seekers & Organizers */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 mb-8 sm:mb-12 lg:mb-16">
          <Card
            title="For Event Seekers"
            content="Whether you are planning a night out, attending a global summit, or exploring new hobbies, EventAST ensures you never miss out on experiences that bring joy, learning, and connection."
            icon="👥"
          />
          <Card
            title="For Organizers"
            content="We provide a powerful platform to reach wider audiences, streamline ticket sales, and manage events effectively, so you can focus on creating remarkable experiences while we handle the rest."
            icon="🎪"
          />
        </div>

        {/* Our Promise */}
        <div className="text-center">
          <Card
            title="Our Promise"
            content="At EventAST, we do not just list events. We create connections, fuel passions, and open doors to experiences that shape lives. With us, every click is a step closer to your next great memory. Because here, it is not just about booking events. It is about living them."
            icon="💝"
            className="max-w-4xl mx-auto bg-gradient-to-r from-emerald-50 to-blue-50 border-2 border-emerald-200"
          />
        </div>
      </div>
    </section>
  );
}
