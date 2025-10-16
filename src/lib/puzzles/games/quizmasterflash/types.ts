export type Coordinates = [lng: number, lat: number];

export interface Clue {
  text: string;
  revealed: boolean;
  coordinates: Coordinates | null;
}
