type MapBounds = { west: number; east: number; north: number; south: number };

const mercatorLatitude = (latitude: number) => Math.asinh(Math.tan(latitude * Math.PI / 180));

// The map uses Web Mercator; a linear latitude scale would misalign its markers.
export function projectDelhiLocation(longitude: number, latitude: number, bounds: MapBounds) {
  const north = mercatorLatitude(bounds.north);
  const south = mercatorLatitude(bounds.south);
  return {
    x: (longitude - bounds.west) / (bounds.east - bounds.west) * 100,
    y: (north - mercatorLatitude(latitude)) / (north - south) * 100,
  };
}
