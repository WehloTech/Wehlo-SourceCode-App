import { boot } from 'quasar/wrappers'
import ECharts from 'vue-echarts'

// 👉 ECharts core
import { use } from 'echarts/core'

// 👉 Renderer (Canvas = best for many charts)
import { CanvasRenderer } from 'echarts/renderers'

// 👉 Chart types (import ONLY what you use)
import { LineChart, BarChart, PieChart } from 'echarts/charts'

// 👉 Components
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
  TitleComponent
} from 'echarts/components'

// 👉 Register ECharts modules (TREE-SHAKING)
use([
  CanvasRenderer,
  LineChart,
  BarChart,
  PieChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  TitleComponent
])

export default boot(({ app }) => {
  // Global component <v-chart />
  app.component('v-chart', ECharts)
})
