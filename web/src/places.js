// The places a company can be in, and which department has which floor of the building. Shared by the page and the local server.
export const PLACES = { island: 'Island', office: 'Office', building: 'Building', hacker: 'Hacker hub' }
/** Where a company with one department can be. The building only comes with the second department. */
export const SMALL = Object.fromEntries(Object.entries(PLACES).filter(([k]) => k != 'building'))
/** The CEO gets a floor of their own as soon as there are two departments. */
export const hasCeo = e => e?.depts.length > 1
/** One floor for each department and the CEO on top. No empty floors. */
export const totalFloors = e => e.depts.length + (hasCeo(e) ? 1 : 0)
export const ceoFloor = e => hasCeo(e) ? totalFloors(e) : 0
export const floorOwner = (e, n) => e?.depts.find(d => d.floor == n)
