export interface Tile {
  label: string; // Description of the tile
  key: string; // Unique identifier
  selected: boolean; // Whether the tile is currently selected
  hide: boolean; // Whether the tile is currently revealed
  show_hint: boolean; // Whether the tile is currently showing a hint
}

export interface Entry {
  label: string; // Description of the entry
  matching_strings: Array<string>; // Unique identifiers of the tiles that make up the entry
}
