export const CAPO_OPTIONS = [
  { value: "0", label: "No Capo" },
  ...Array.from({ length: 11 }, (_, index) => {
    const fret = index + 1
    return { value: String(fret), label: `Capo ${fret}` }
  }),
]
