// Papers and photos live here, so adding one never means touching the page itself.

// "figure" is optional: put an image in assets/photos and it appears beside the paper.
const PAPERS = [
  {
    key: "rathor2026decomposing", year: 2026, type: "article",
    title: "Decomposing the images of the Jones matrix microscope for quantitative analysis",
    authors: ["M. Rathor", "S. K. Chaubey", "A. Debnath", "R. Tamang", "B. Koch", "R. K. Singh"],
    venue: "Journal of the Optical Society of America A", volume: "43", issue: "8", pages: "D10–D18",
    doi: "10.1364/JOSAA.589616", figure: "assets/photos/paper-josaa.jpg"
  },
  {
    key: "chaubey2025dual", year: 2025, type: "article",
    title: "Dual field-of-view polarization digital holographic microscope for live-cell imaging",
    authors: ["S. K. Chaubey", "M. Rathor", "A. Debnath", "R. Tamang", "B. Koch", "R. K. Singh"],
    venue: "Optics Letters", volume: "50", issue: "21", pages: "6642–6645",
    doi: "10.1364/OL.570988", figure: "assets/photos/paper-optics-letters.jpg"
  },
  {
    key: "chaubey2025unravelling", year: 2025, type: "article",
    title: "Unravelling cellular anisotropy in human glioblastoma cells via Jones matrix decomposition",
    authors: ["S. K. Chaubey", "M. Rathor", "A. Debnath", "R. Tamang", "B. Koch", "R. K. Singh"],
    venue: "Opto-Electronics Plus", volume: "1", issue: "2", pages: "250007",
    doi: "10.67704/oep.2025.250007", figure: "assets/photos/paper-oep.jpg"
  },
  {
    key: "chaubey2025quantitative", year: 2025, type: "inproceedings",
    title: "Quantitative analysis of samples via Jones matrix",
    authors: ["S. K. Chaubey", "M. Rathor", "A. Debnath", "R. K. Singh"],
    venue: "SPIE Future Sensing Technologies 2025", volume: "", issue: "", pages: "",
    doi: "10.1117/12.3073810", figure: "assets/photos/paper-spie.jpg"
  }
];

// Empty slots show only while previewing on your own computer, never on the live site.
const PHOTOS = [
  { file: "assets/photos/optical-table.jpg", want: "You at the optical table", caption: "At the optical table", wide: true },
  { file: "assets/photos/setup.jpg", want: "Close-up of a setup you built", caption: "One of the setups" },
  { file: "assets/photos/conference.jpg", want: "You at a conference or poster", caption: "Presenting" },
  { file: "assets/photos/team.jpg", want: "You with your labmates", caption: "With the lab" },
  { file: "assets/photos/outside-lab.jpg", want: "Life outside the lab", caption: "Outside the lab" }
];
