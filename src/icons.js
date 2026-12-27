import {
  Car,
  Menu,
  Footprints,
  Users,
  Wallet,
  ChartLine,
  Smile,
  Sunset,
  Sun,
  Volume2,
  VolumeX,
  ChartColumnIncreasing,
  Save,
  CircleHelp,
  Glasses,
  Layers,
  Compass,
  Plus,
  Minus,
  RotateCcw,
  MapPinned,
  Pause,
  Play,
  MousePointer2,
  Road,
  House,
  Building2,
  Factory,
  Trees,
  Zap,
  Droplet,
  School,
  Hospital,
  BusFront,
  TrainFront,
  ArrowUpFromLine,
  Pickaxe,
  Landmark,
  Flag,
  X,
  Radio,
  ScanSearch,
  FilePlus2,
  Camera,
  Maximize2,
  Map,
  Undo2,
  RotateCw,
  ChartSpline,
  HardHat,
  TrainTrack,
  Eye,
  Navigation
} from 'lucide'
const icons = {
  Car,
  Menu,
  Footprints,
  Users,
  Wallet,
  ChartLine,
  Smile,
  Sunset,
  Sun,
  Volume2,
  VolumeX,
  ChartColumnIncreasing,
  Save,
  CircleHelp,
  Glasses,
  Layers,
  Compass,
  Plus,
  Minus,
  RotateCcw,
  MapPinned,
  Pause,
  Play,
  MousePointer2,
  Road,
  House,
  Building2,
  Factory,
  Trees,
  Zap,
  Droplet,
  School,
  Hospital,
  BusFront,
  TrainFront,
  ArrowUpFromLine,
  Pickaxe,
  Landmark,
  Flag,
  X,
  Radio,
  ScanSearch,
  FilePlus2,
  Camera,
  Maximize2,
  Map,
  Undo2,
  RotateCw,
  ChartSpline,
  HardHat,
  TrainTrack,
  Eye,
  Navigation
}
export const icon = (k, size = 20) =>
  '<svg aria-hidden="true" width="' +
  size +
  '" height="' +
  size +
  '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">' +
  icons[k]
    .map(
      ([e, attrs]) =>
        '<' +
        e +
        ' ' +
        Object.entries(attrs)
          .map(([k, v]) => k + '="' + v + '"')
          .join(' ') +
        '/>'
    )
    .join('') +
  '</svg>'
