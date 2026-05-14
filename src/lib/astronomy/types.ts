/**
 * Shared astronomy types. Kept narrow so the rest of the app can speak in
 * domain terms (Observer, DarkWindow) rather than library-specific shapes.
 */

export interface Location {
	latitude: number;
	longitude: number;
	elevationMeters?: number;
	label?: string;
	timezone?: string;
}

export interface SkyPosition {
	altitudeDeg: number;
	azimuthDeg: number;
}

export interface RiseSet {
	rise: Date | null;
	set: Date | null;
}

/**
 * The "dark window" for a given night: the span when the sun is far enough
 * below the horizon for proper deep-sky observation. We label which class
 * of darkness was actually reached so the UI can be honest with the user.
 */
export type DarknessClass = 'astronomical' | 'nautical' | 'civil' | 'none';

export interface DarkWindow {
	/** Class of darkness reached this night. */
	class: DarknessClass;
	/** Start of true darkness (sun at -18°, -12° or -6° depending on class). */
	start: Date | null;
	/** End of true darkness (morning crossing back up). */
	end: Date | null;
	/** Sunset / sunrise that bookend the night. */
	sunset: Date | null;
	sunrise: Date | null;
	/** Duration of the dark window in hours; 0 if the sky never gets dark. */
	hours: number;
}
