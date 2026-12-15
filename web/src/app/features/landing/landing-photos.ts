/**
 * The landing page's photographs: licensed Wikimedia Commons stand-ins until the shop has its own (docs/brand/README.md
 * lists the shots to replace them). Files live in public/images/landing; credits are shown once, in the page's footer
 * line, never under a picture.
 */
export interface LandingPhoto {
  readonly id: string;
  /** Files by width, smallest first; the last one is the src. */
  readonly widths: readonly number[];
  readonly width: number;
  readonly height: number;
  readonly alt: string;
  readonly author: string;
  readonly licence: string;
  readonly licenceUrl: string;
  readonly page: string;
}

const DIR = 'images/landing';

export function photoFile(photo: LandingPhoto, width: number): string {
  return photo.id === HERO.id && width === 1600 ? `${DIR}/photo-${photo.id}.jpg` : `${DIR}/photo-${photo.id}-${width}.jpg`;
}

export function photoSrcset(photo: LandingPhoto): string {
  return photo.widths.map((w) => `${photoFile(photo, w)} ${w}w`).join(', ');
}

export function photoSrc(photo: LandingPhoto): string {
  return photoFile(photo, photo.widths[photo.widths.length - 1]);
}

export const HERO: LandingPhoto = {
  id: 'f87651573',
  widths: [500, 960, 1280, 1600],
  width: 1600,
  height: 1203,
  alt: 'Close-up of dark roasted coffee beans with an oily sheen',
  author: 'Unknown author',
  licence: 'CC BY-SA 3.0',
  licenceUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
  page: 'https://commons.wikimedia.org/wiki/File:Espresso-roasted_coffee_beans_(cropped).jpg',
};

export const PLANTATION: LandingPhoto = {
  id: 'f91454785',
  widths: [500, 960],
  width: 960,
  height: 720,
  alt: 'Rows of coffee shrubs covering a green mountain slope under a clear sky',
  author: 'Pigment-Ink',
  licence: 'CC BY-SA 4.0',
  licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
  page: 'https://commons.wikimedia.org/wiki/File:Coffee_plantations_on_the_Camino_de_Costa_Rica.jpg',
};

export const GREEN_BEANS: LandingPhoto = {
  id: 'f128190371',
  widths: [500, 960],
  width: 960,
  height: 722,
  alt: 'Pale green unroasted coffee beans',
  author: 'Michael Allen Smith',
  licence: 'CC BY-SA 2.0',
  licenceUrl: 'https://creativecommons.org/licenses/by-sa/2.0',
  page: 'https://commons.wikimedia.org/wiki/File:Green_Coffee_Beans_(4075921494).jpg',
};

export const WHOLE_BEANS: LandingPhoto = {
  id: 'f84555822',
  widths: [500, 960],
  width: 960,
  height: 1280,
  alt: 'A heap of medium roasted whole coffee beans',
  author: 'Roger Burger',
  licence: 'CC0',
  licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
  page: 'https://commons.wikimedia.org/wiki/File:Roasted_arabica_coffee_beans_Minca.jpg',
};

export const GROUND: LandingPhoto = {
  id: 'f56710941',
  widths: [500, 960],
  width: 960,
  height: 780,
  alt: 'A mound of ground coffee on a white plate',
  author: '-Abe',
  licence: 'CC BY-SA 4.0',
  licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
  page: 'https://commons.wikimedia.org/wiki/File:Caf%C3%A9_molido.jpg',
};

export const SACKS: LandingPhoto = {
  id: 'f10936116',
  widths: [500, 960],
  width: 960,
  height: 543,
  alt: 'Folded jute coffee sacks stacked on each other',
  author: 'Downtowngal',
  licence: 'Public domain',
  licenceUrl: 'https://creativecommons.org/publicdomain/mark/1.0/',
  page: 'https://commons.wikimedia.org/wiki/File:Coffee_sacks_edges.jpg',
};

export const LANDING_PHOTOS: readonly LandingPhoto[] = [HERO, PLANTATION, GREEN_BEANS, WHOLE_BEANS, GROUND, SACKS];
