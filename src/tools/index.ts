import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { ToolName } from '../engine/types';
import type { ToolProps } from './kit';

type Loader = () => Promise<{ default: ComponentType<ToolProps> }>;
export const LOAD: Record<ToolName, Loader> = {
  AreaGrid: () => import('./AreaGrid'), NumberLine: () => import('./NumberLine'), FractionBars: () => import('./FractionBars'), FractionPies: () => import('./FractionPies'),
  BaseTenBlocks: () => import('./BaseTenBlocks'), DecimalGrid: () => import('./DecimalGrid'), PercentGrid: () => import('./PercentGrid'), ArrayBuilder: () => import('./ArrayBuilder'),
  BalanceScale: () => import('./BalanceScale'), AlgebraTiles: () => import('./AlgebraTiles'), PatternBuilder: () => import('./PatternBuilder'), ShapeSorter: () => import('./ShapeSorter'),
  GeometryLab: () => import('./GeometryLab'), CoordinateGrid: () => import('./CoordinateGrid'), FunctionGraph: () => import('./FunctionGraph'), ChanceLab: () => import('./ChanceLab'),
  DataPlot: () => import('./DataPlot'), RatioTable: () => import('./RatioTable'), PercentBar: () => import('./PercentBar'), GrowthChart: () => import('./GrowthChart'), Clock: () => import('./Clock'),
  Ruler: () => import('./Ruler'), VoxelBox: () => import('./VoxelBox'), CodeStepper: () => import('./CodeStepper'), CalculatorTrace: () => import('./CalculatorTrace'), FactorTiles: () => import('./FactorTiles'), MultiplesVenn: () => import('./MultiplesVenn'),
};
export const TOOL_VIEWS = Object.fromEntries(Object.entries(LOAD).map(([k, f]) => [k, lazy(f)])) as Record<ToolName, LazyExoticComponent<ComponentType<ToolProps>>>;
export const TOOL_INFO: Record<ToolName, { name: string; what: string }> = {
  AreaGrid: { name: 'Area Grid', what: 'Paint and stretch shapes. Count squares and edges.' }, NumberLine: { name: 'Number Line', what: 'Slide points. See which way a number jumps.' },
  FractionBars: { name: 'Fraction Bars', what: 'Cut bars into parts and compare them.' }, FractionPies: { name: 'Fraction Pies', what: 'Share out plates of different sizes.' },
  BaseTenBlocks: { name: 'Base Ten Blocks', what: 'Build numbers from cubes, rods and flats.' }, DecimalGrid: { name: 'Decimal Grid', what: 'Shade parts of 100 small squares.' },
  PercentGrid: { name: 'Percent Grid', what: 'See percents as squares out of 100.' }, ArrayBuilder: { name: 'Dot Builder', what: 'Make rows of dots, or share them out.' },
  BalanceScale: { name: 'Balance Scale', what: 'Check if both sides weigh the same.' }, AlgebraTiles: { name: 'Algebra Tiles', what: 'Build rules from tiles and rectangles.' },
  PatternBuilder: { name: 'Pattern Builder', what: 'Watch a pattern grow, step by step.' }, ShapeSorter: { name: 'Shape Sorter', what: 'Turn shapes. Check sides and corners.' },
  GeometryLab: { name: 'Geometry Lab', what: 'Build triangles, circles and angles.' }, CoordinateGrid: { name: 'Coordinate Grid', what: 'Move lines and points on a grid.' },
  FunctionGraph: { name: 'Graph Lab', what: 'Slide along curves and read them.' }, ChanceLab: { name: 'Dice and Coin Lab', what: 'Roll, flip and count every outcome.' },
  DataPlot: { name: 'Data Plot', what: 'Move dots and bars. Find the balance point.' }, RatioTable: { name: 'Ratio Table', what: 'Grow two numbers together.' },
  PercentBar: { name: 'Percent Bar', what: 'Stretch and shrink bars by a percent.' }, GrowthChart: { name: 'Growth Chart', what: 'Repeat a change again and again.' },
  Clock: { name: 'Clock', what: 'Turn the hands. Count the minutes.' }, Ruler: { name: 'Ruler', what: 'Measure ropes in centimetres.' }, VoxelBox: { name: 'Cube Box', what: 'Stack small cubes into boxes.' },
  CodeStepper: { name: 'Code Stepper', what: 'Run small programs one line at a time.' }, CalculatorTrace: { name: 'Calculator Trace', what: 'Watch a sum get worked out in steps.' },
  FactorTiles: { name: 'Factor Tiles', what: 'Put tiles in rows. Look for leftovers.' }, MultiplesVenn: { name: 'Times Table Circles', what: 'Find numbers in two times tables.' },
};
