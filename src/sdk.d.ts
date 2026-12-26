interface NumericParameter {
  key: string;
  label: string;
  min: number;
  max: number;
  value: number;
  step: number;
  help: string;
  continuous?: boolean;
  legacyValue?: number;
}
interface GeneratorEntry {
  id: string;
  name: string;
  category: string;
  description: string;
  defaultPalette?: string;
  defaultPresetName?: string;
  params: NumericParameter[];
  render: (context: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
    width: number, height: number, params: Record<string,number>, seed: number, colors: string[]) => void;
}
interface PreviewInput {
  generator:string; params:Record<string,number>; seed:number; colors:string[]; width:number; height:number;
}

declare var EntropyGenerators: GeneratorEntry[];
declare var registerEntropyGenerators: (entries: GeneratorEntry[]) => void;
