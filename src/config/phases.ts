/* Phases: screens that belong to Phase 2 or later carry a tag; "Pilot only" in
 * the Prototype panel hides them (decisions of 17 Dec). Everything phase-bound
 * reads the flags from the sample-data store. */
export interface PhaseSource {
  flags?: Record<string, any> | null
  setup?: Record<string, any> | null
  [key: string]: any
}

export const pilotOnly = (s?: PhaseSource | null): boolean => !!(s && s.flags && s.flags.pilotOnly)

/* part of the demo since 17 Dec (E-19.5): washer add-on suggestions and the customer's Add a service. Can be turned off in the Prototype panel */
export const addonsOn = (s?: PhaseSource | null): boolean =>
  !(s && s.flags && s.flags.addons === false)

/* S-26.6 / S-26.7 / M-23.5 (Phase 2 samples, off with "Pilot only"): no connection, a server error, large text */
export const isOffline = (s?: PhaseSource | null): boolean =>
  !!(s && s.flags && s.flags.offline) && !pilotOnly(s)
export const isServerError = (s?: PhaseSource | null): boolean =>
  !!(s && s.flags && s.flags.serverError) && !pilotOnly(s)
export const isLargeText = (s?: PhaseSource | null): boolean =>
  !!(s && s.flags && s.flags.largeText) && !pilotOnly(s)

export const NET_MSG =
  'No connection, so this wasn’t sent. What you typed is saved; try again when you’re back online.'
