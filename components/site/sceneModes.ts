// Режимите на 3D сцената — в отделен файл, за да не се зарежда three.js заради един списък.
export type SceneMode = "geometry" | "wave" | "symmetry";

export const SCENE_MODES: { id: SceneMode; label: string; caption: string }[] = [
  { id: "geometry", label: "Геометрия", caption: "Вписани многостени — пространствено мислене" },
  { id: "wave", label: "Вълна", caption: "Функции в движение — синусоида в пространството" },
  { id: "symmetry", label: "Симетрия", caption: "Ротационна симетрия от шести ред" },
];
