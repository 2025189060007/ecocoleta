export interface MapPoint {
  id: number;
  nome: string;
  endereco: string;
  latitude: number;
  longitude: number;
  materiais?: string[];
}

export interface UserCoordinates {
  latitude: number;
  longitude: number;
}

export interface EcoMapProps {
  points: MapPoint[];
  userLocation?: UserCoordinates | null;
  height?: number;
  onSelectPoint?: (id: number) => void;
  pickerCoordinate?: UserCoordinates | null;
  onPickCoordinate?: (coords: UserCoordinates) => void;
}
