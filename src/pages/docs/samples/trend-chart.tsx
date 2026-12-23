import { TrendChart } from '@/components/lede/blocks/trend-chart';

const orders = [
  { label: 'Oct 6', value: 31 }, { label: 'Oct 13', value: 28 }, { label: 'Oct 20', value: 36 },
  { label: 'Oct 27', value: 40 }, { label: 'Nov 3', value: 44 }, { label: 'Nov 10', value: 47 },
];

export function Orders() {
  return (
    <TrendChart
      title="Orders each week"
      summary="Up by half since early October"
      kind="columns"
      points={orders}
      columns={{ label: 'Week of', value: 'Orders' }}
    />
  );
}
