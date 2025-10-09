import { Card, CardContent } from "@/components/ui/card";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import bmwM4 from "@/assets/cars/bmw-m4.jpg";
import ferrariSF90 from "@/assets/cars/ferrari-sf90.jpg";
import landRoverDefender from "@/assets/cars/land-rover-defender.jpg";
import mercedesMaybach from "@/assets/cars/mercedes-maybach.jpg";
import porscheYellow from "@/assets/cars/porsche-yellow.jpg";
import porscheTrack from "@/assets/cars/porsche-track.jpg";
import porscheWhite from "@/assets/cars/porsche-white.jpg";

const carImages = [
  { src: bmwM4, alt: "BMW M4 CS - Power and Precision" },
  { src: ferrariSF90, alt: "Ferrari SF90 - Excellence in Motion" },
  { src: landRoverDefender, alt: "Land Rover Defender - Unstoppable Force" },
  { src: mercedesMaybach, alt: "Mercedes-Maybach SL - Luxury Meets Performance" },
  { src: porscheYellow, alt: "Porsche GT3 RS - Track Domination" },
  { src: porscheTrack, alt: "Porsche GT3 RS - Racing Heritage" },
  { src: porscheWhite, alt: "Porsche GT3 RS - Pure Performance" },
];

export const MotivationalCarGallery = () => {
  return (
    <div className="w-full space-y-4">
      <div className="text-center">
        <h2 className="text-3xl font-bold text-foreground mb-2">
          Your Success Destination
        </h2>
        <p className="text-muted-foreground">
          Every winning trade brings you closer to your dreams
        </p>
      </div>
      
      <Carousel
        opts={{
          align: "start",
          loop: true,
        }}
        className="w-full"
      >
        <CarouselContent>
          {carImages.map((car, index) => (
            <CarouselItem key={index} className="md:basis-1/2 lg:basis-1/3">
              <div className="p-1">
                <Card className="border-2 hover:border-primary transition-all duration-300 hover:shadow-glow">
                  <CardContent className="p-0">
                    <div className="relative aspect-video overflow-hidden rounded-lg">
                      <img
                        src={car.src}
                        alt={car.alt}
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-background/20 to-transparent" />
                      <div className="absolute bottom-0 left-0 right-0 p-4">
                        <p className="text-sm font-medium text-foreground drop-shadow-lg">
                          {car.alt}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious className="left-2" />
        <CarouselNext className="right-2" />
      </Carousel>
    </div>
  );
};
