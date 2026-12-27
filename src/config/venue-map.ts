import venueMapImage from '../../public/venue-map.webp';
import venueMapInlineImage from '../../public/venue-map-inline.webp';

/**
 * The illustrated map from the invitation. Imported rather than referenced by URL: the site gate
 * would redirect the image optimizer's own fetch of a /public file to /unlock.
 */
export const venueMap = {
  /** Shown on the page, at most 768px wide: a 1600px copy covers that on a 2x screen. */
  src: venueMapInlineImage,
  /** The full 4250px file, opened on tap so a guest can pinch-zoom into the small labels. */
  fullSize: venueMapImage,
  alt: 'Illustrated map of downtown San Antonio. Parking Garage A sits on North Alamo near Alamo Plaza and Parking Garage B sits beside The Alamo on Crockett Street; a rideshare drop-off is marked at Fogo de Chão on East Commerce Street. Arrows from all three lead to a gold star at Mexico Ceaty, inside Rivercenter Mall on the river level.',
};
