/**
 * The names of the software products, for the 3D slabs on the Software page. The 3D scene is built outside the
 * page's React tree, so the site provider hands the names over here and the scene reads them when it is made.
 */
let names: string[] = ["Sena Parvesh", "Vedyaseva", "Nadi Grid", "Bodhiyantra"];

export const setSoftwareNames = (next: string[]) => {
  names = next;
};
export const getSoftwareNames = () => names;
