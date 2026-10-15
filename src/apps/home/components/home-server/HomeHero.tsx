interface HomeHeroProps {
  title: string;
  subtitle: React.ReactNode;
}

export default function HomeHero({ title, subtitle }: HomeHeroProps) {
  return (
    <div className="text-center mb-8 sm:mb-12 md:mb-16 lg:mb-20">
      <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-extrabold text-gray-900 mb-6 sm:mb-8 bg-gradient-to-r from-gray-900 via-[#594fb6] to-gray-900 bg-clip-text text-transparent leading-tight">
        {title}
      </h1>
      <p className="text-xl sm:text-2xl md:text-3xl lg:text-4xl text-gray-600 max-w-4xl sm:max-w-5xl lg:max-w-6xl mx-auto leading-relaxed px-4 font-normal">
        {subtitle}
      </p>
    </div>
  );
}
