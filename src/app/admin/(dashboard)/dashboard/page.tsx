"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  Row,
  Col,
  Card,
  Progress,
  Table,
  Tag,
  Tooltip as AntTooltip,
  Button,
  Empty,
  Skeleton,
  Alert,
} from "antd";
import {
  ReloadOutlined,
  ContainerOutlined,
  TeamOutlined,
  ExclamationCircleOutlined,
  CarOutlined,
  ClockCircleOutlined,
  CheckCircleFilled,
  CloseCircleFilled,
  ScheduleOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import {
  ResponsiveContainer,
  ComposedChart,
  BarChart,
  PieChart,
  Pie,
  Cell,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import dayjs from "dayjs";
import { useVuteqSso } from "@vuteq/sso-client-react/react";
import { bffRequest } from "@/src/lib/client-api";

const numberFormatter = new Intl.NumberFormat("en-US");
const chartColors = ["#4c6a85", "#6f8da4", "#93a8b8", "#b4c3cd", "#d0dbe1", "#3a4e61"];

interface AdminDashboardData {
  kpi: {
    totalPart2R: number;
    totalPart4R: number;
    totalParts: number;
    totalStock2R: number;
    totalStock4R: number;
    totalStock: number;
    outOfStockCount: number;
    lowStockCount: number;
    todayPacked2R: number;
    todayPacked4R: number;
    todayPackedTotal: number;
    todayPlanTotal: number;
    fulfillmentRate: number;
    activeLinesCount: number;
    totalLines: number;
    todayDeliveryCount: number;
    todayDeliveredQty: number;
    openProblemsCount: number;
    todayDowntimeMinutes: number;
    pendingOpnamesCount: number;
  };
  priority: {
    key: string;
    label: string;
    detail: string;
    value: number;
    tone: "danger" | "warning" | "neutral";
  }[];
  trends: {
    date: string;
    label: string;
    dayName: string;
    packed2R: number;
    packed4R: number;
    packedTotal: number;
    deliveredQty: number;
  }[];
  stockDistribution: {
    Name: string;
    Code: string;
    Type: string;
    Total: number;
  }[];
  customerDistribution: {
    Name: string;
    Total: number;
  }[];
  recentPacking: {
    id: number;
    lineNo: string;
    packingReqNo: string;
    customerPartNo: string;
    explannerNo: string;
    type: string;
    qtyPlan: number;
    qtyActualPacking: number;
    jamMulai: string;
    jamSelesai: string;
    status: string;
    pic: string;
    createdAt: string;
  }[];
  recentProblems: {
    id: number;
    problemItem: string;
    pic: string;
    menit: number;
    slOrDl: string;
    status: string;
    keterangan: string;
    createdAt: string;
  }[];
  recentDeliveries: {
    id: number;
    noDo: string;
    customer: string;
    driver: string;
    itemCount: number;
    totalQty: number;
    date: string;
  }[];
}

function PriorityMetric({
  icon,
  label,
  value: metricValue,
  detail,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  detail: string;
  tone: "danger" | "warning" | "neutral";
}) {
  return (
    <div className={`dashboard-priority dashboard-priority--${tone}`}>
      <span className="dashboard-priority__icon">{icon}</span>
      <div className="dashboard-priority__copy">
        <span>{label}</span>
        <small>{detail}</small>
      </div>
      <strong>{numberFormatter.format(metricValue)}</strong>
    </div>
  );
}

function DistributionDonut({
  title,
  subtitle,
  items,
  emptyText,
}: {
  title: string;
  subtitle: string;
  items: { Name: string; Total: number }[];
  emptyText: string;
}) {
  const total = items.reduce((sum, item) => sum + item.Total, 0);
  return (
    <Card
      className="dashboard-card"
      title={
        <div className="dashboard-card-title">
          <span>{title}</span>
          <small>{subtitle}</small>
        </div>
      }
    >
      {items.length && total > 0 ? (
        <div className="dashboard-donut-layout">
          <div className="dashboard-donut-chart">
            <ResponsiveContainer width="100%" height={230}>
              <PieChart>
                <Pie
                  data={items}
                  dataKey="Total"
                  nameKey="Name"
                  innerRadius={58}
                  outerRadius={84}
                  paddingAngle={3}
                  stroke="#fcfcfa"
                  strokeWidth={2}
                  isAnimationActive={false}
                >
                  {items.map((item, index) => (
                    <Cell
                      key={`${item.Name}-${index}`}
                      fill={chartColors[index % chartColors.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(metric) => [numberFormatter.format(Number(metric)), "PCS"]}
                  contentStyle={{
                    borderRadius: 6,
                    borderColor: "#d9dddf",
                    boxShadow: "0 8px 24px rgba(38,53,69,.12)",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="dashboard-donut-total">
              <strong>{numberFormatter.format(total)}</strong>
              <span>total pcs</span>
            </div>
          </div>
          <div className="dashboard-donut-legend">
            {items.map((item, index) => (
              <div key={`${item.Name}-${index}`}>
                <i style={{ background: chartColors[index % chartColors.length] }} />
                <span title={item.Name}>{item.Name}</span>
                <strong>{numberFormatter.format(item.Total)}</strong>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={emptyText} />
      )}
    </Card>
  );
}

export default function AdminDashboardPage() {
  const { session } = useVuteqSso();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<AdminDashboardData | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await bffRequest<AdminDashboardData>("dashboard-admin");
      setData(res);
    } catch (err: any) {
      setError(err?.message || "Gagal memuat data admin dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading && !data) {
    return (
      <div className="dashboard-loading">
        <Skeleton active paragraph={{ rows: 14 }} />
      </div>
    );
  }

  const kpi = data?.kpi || {
    totalPart2R: 0,
    totalPart4R: 0,
    totalParts: 0,
    totalStock2R: 0,
    totalStock4R: 0,
    totalStock: 0,
    outOfStockCount: 0,
    lowStockCount: 0,
    todayPacked2R: 0,
    todayPacked4R: 0,
    todayPackedTotal: 0,
    todayPlanTotal: 0,
    fulfillmentRate: 0,
    activeLinesCount: 0,
    totalLines: 8,
    todayDeliveryCount: 0,
    todayDeliveredQty: 0,
    openProblemsCount: 0,
    todayDowntimeMinutes: 0,
    pendingOpnamesCount: 0,
  };

  const priorityItems = data?.priority || [];
  const trends = data?.trends || [];
  const stockDist = data?.stockDistribution || [];
  const recentPacking = data?.recentPacking || [];
  const recentProblems = data?.recentProblems || [];

  return (
    <main className="dashboard-page">
      {/* Header */}
      <header className="dashboard-heading">
        <div>
          <h1>Warehouse operations overview</h1>
          <p>Monitoring real-time throughput packing, kesehatan stok, dan kelancaran operasional lini.</p>
        </div>
        <AntTooltip title="Segarkan data dashboard">
          <Button
            icon={<ReloadOutlined spin={loading} />}
            loading={loading}
            onClick={loadDashboard}
          >
            Refresh
          </Button>
        </AntTooltip>
      </header>

      {error ? (
        <Alert
          className="dashboard-inline-alert"
          type="warning"
          showIcon
          message="Menampilkan data terakhir yang tersedia"
          description={error}
        />
      ) : null}

      {/* KPI Summary Banner matching it-full */}
      <section className="dashboard-summary" aria-label="Warehouse operational summary">
        <div className="dashboard-summary__main">
          <span className="dashboard-summary__icon">
            <ContainerOutlined />
          </span>
          <div>
            <span className="dashboard-summary__label">Output Packing Hari Ini</span>
            <strong>{numberFormatter.format(kpi.todayPackedTotal)} PCS</strong>
            <span className="dashboard-summary__caption">
              2R: {numberFormatter.format(kpi.todayPacked2R)} pcs | 4R: {numberFormatter.format(kpi.todayPacked4R)} pcs
            </span>
          </div>
        </div>

        <div className="dashboard-summary__health">
          <div className="dashboard-summary__health-copy">
            <span>Pencapaian Target Hari Ini</span>
            <strong>{kpi.fulfillmentRate}%</strong>
          </div>
          <Progress
            percent={kpi.fulfillmentRate}
            showInfo={false}
            strokeColor="#4c6a85"
            trailColor="#dce5ea"
          />
          <small>
            {numberFormatter.format(kpi.todayPackedTotal)} dari target {numberFormatter.format(kpi.todayPlanTotal)} pcs
          </small>
        </div>

        <div className="dashboard-summary__facts">
          <div>
            <span>Line Packing Aktif</span>
            <strong>{kpi.activeLinesCount} / {kpi.totalLines} Line</strong>
          </div>
          <div>
            <span>Pengiriman / DO Hari Ini</span>
            <strong>{numberFormatter.format(kpi.todayDeliveryCount)} DO</strong>
          </div>
          <div>
            <span>Kendala / Downtime</span>
            <strong className={kpi.todayDowntimeMinutes > 0 ? "dashboard-text-danger" : ""}>
              {numberFormatter.format(kpi.todayDowntimeMinutes)} Min
            </strong>
          </div>
        </div>
      </section>

      {/* Needs Attention Priority Grid */}
      <section aria-labelledby="attention-heading">
        <div className="dashboard-section-heading">
          <div>
            <h2 id="attention-heading">Prioritas Perhatian Operasional</h2>
            <p>Hambatan lini produksi dan aktivitas inventaris yang memerlukan tindak lanjut.</p>
          </div>
          <span>
            {numberFormatter.format(kpi.openProblemsCount + kpi.outOfStockCount + kpi.lowStockCount)} item prioritas
          </span>
        </div>
        <div className="dashboard-priority-grid">
          {priorityItems.map((item) => (
            <PriorityMetric
              key={item.key}
              icon={
                item.key === "openProblems" ? (
                  <ExclamationCircleOutlined />
                ) : item.key === "outOfStock" ? (
                  <CloseCircleFilled />
                ) : item.key === "lowStock" ? (
                  <WarningOutlined />
                ) : item.key === "pendingOpnames" ? (
                  <ClockCircleOutlined />
                ) : item.key === "deliveriesToday" ? (
                  <CarOutlined />
                ) : (
                  <ScheduleOutlined />
                )
              }
              label={item.label}
              value={item.value}
              detail={item.detail}
              tone={item.tone}
            />
          ))}
        </div>
      </section>

      {/* Charts Row: 7-Day Trend & Top Stock Distribution */}
      <Row gutter={[16, 16]}>
        <Col xs={24} xl={16}>
          <Card
            className="dashboard-card"
            title={
              <div className="dashboard-card-title">
                <span>Tren Output Packing & Pengiriman (7 Hari Terakhir)</span>
                <small>Volume packing aktual harian (2R & 4R) dibandingkan pemenuhan pengiriman (DO)</small>
              </div>
            }
          >
            {trends.length ? (
              <>
                <ResponsiveContainer width="100%" height={280}>
                  <ComposedChart
                    data={trends}
                    margin={{ top: 12, right: 8, left: -18, bottom: 0 }}
                  >
                    <CartesianGrid stroke="#e6ebee" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tickLine={false}
                      axisLine={false}
                      fontSize={11}
                      tickMargin={10}
                    />
                    <YAxis
                      allowDecimals={false}
                      tickLine={false}
                      axisLine={false}
                      fontSize={11}
                    />
                    <Tooltip
                      formatter={(val, name) => [numberFormatter.format(Number(val)), String(name)]}
                      contentStyle={{
                        borderRadius: 6,
                        borderColor: "#d9dddf",
                        boxShadow: "0 8px 24px rgba(38,53,69,.12)",
                      }}
                    />
                    <Bar
                      name="Packing 2R"
                      dataKey="packed2R"
                      stackId="a"
                      fill="#4c6a85"
                      radius={[0, 0, 0, 0]}
                      maxBarSize={28}
                      isAnimationActive={false}
                    />
                    <Bar
                      name="Packing 4R"
                      dataKey="packed4R"
                      stackId="a"
                      fill="#8ca3b5"
                      radius={[3, 3, 0, 0]}
                      maxBarSize={28}
                      isAnimationActive={false}
                    />
                    <Line
                      type="monotone"
                      name="Delivery / DO"
                      dataKey="deliveredQty"
                      stroke="#d08b3e"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: "#d08b3e" }}
                      isAnimationActive={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
                <div className="dashboard-chart-legend">
                  <span>
                    <i style={{ background: "#4c6a85" }} />
                    Packing 2R
                  </span>
                  <span>
                    <i style={{ background: "#8ca3b5" }} />
                    Packing 4R
                  </span>
                  <span>
                    <i style={{ background: "#d08b3e", height: 2 }} />
                    Delivery DO (Qty)
                  </span>
                </div>
              </>
            ) : (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="Belum ada riwayat packing 7 hari terakhir"
              />
            )}
          </Card>
        </Col>

        <Col xs={24} xl={8}>
          <DistributionDonut
            title="Komposisi Stok Barang Jadi"
            subtitle="Part dengan kuantitas stok tertinggi di gudang"
            items={stockDist}
            emptyText="Tidak ada data stok"
          />
        </Col>
      </Row>

      {/* Operational Activity Tables */}
      <Row gutter={[16, 16]}>
        <Col xs={24} xl={14}>
          <Card
            className="dashboard-card dashboard-table-card"
            title={
              <div className="dashboard-card-title">
                <span>Transaksi Packing Terbaru</span>
                <small>Aktivitas pencatatan terbaru dari lini packing</small>
              </div>
            }
          >
            <Table
              size="small"
              className="small-table"
              pagination={false}
              rowKey={(row) => String(row.id || Math.random())}
              dataSource={recentPacking}
              locale={{ emptyText: "Belum ada aktivitas packing terbaru" }}
              columns={[
                {
                  title: "PR / Part No",
                  dataIndex: "packingReqNo",
                  render: (val, row) => (
                    <div className="dashboard-table-primary">
                      <strong>{String(val || row.customerPartNo || `ID #${row.id}`)}</strong>
                      <small>Part: {String(row.customerPartNo || "—")}</small>
                    </div>
                  ),
                },
                {
                  title: "Line",
                  dataIndex: "lineNo",
                  width: 80,
                  render: (line) => (
                    <Tag color="blue" style={{ margin: 0 }}>
                      Line {String(line || "—")}
                    </Tag>
                  ),
                },
                {
                  title: "Tipe",
                  dataIndex: "type",
                  width: 65,
                  align: "center",
                  render: (t) => (
                    <Tag color={t === "4R" ? "geekblue" : "purple"} style={{ margin: 0 }}>
                      {String(t || "2R")}
                    </Tag>
                  ),
                },
                {
                  title: "Actual Qty",
                  dataIndex: "qtyActualPacking",
                  width: 100,
                  align: "right",
                  render: (qty) => (
                    <strong className="text-slate-700">
                      {numberFormatter.format(Number(qty || 0))} PCS
                    </strong>
                  ),
                },
                {
                  title: "PIC",
                  dataIndex: "pic",
                  ellipsis: true,
                  render: (p) => <span className="text-xs text-slate-600">{p}</span>,
                },
                {
                  title: "Status",
                  dataIndex: "status",
                  width: 95,
                  align: "center",
                  render: (status) => (
                    <Tag
                      color={
                        status === "APPROVED"
                          ? "success"
                          : status === "REJECTED"
                          ? "error"
                          : "warning"
                      }
                      style={{ margin: 0 }}
                    >
                      {String(status || "PENDING")}
                    </Tag>
                  ),
                },
              ]}
            />
          </Card>
        </Col>

        <Col xs={24} xl={10}>
          <Card
            className="dashboard-card dashboard-table-card"
            title={
              <div className="dashboard-card-title">
                <span>Log Kendala Produksi (Downtime)</span>
                <small>Catatan hambatan operasional dan penanggung jawab</small>
              </div>
            }
          >
            <Table
              size="small"
              className="small-table"
              pagination={false}
              rowKey={(row) => String(row.id || Math.random())}
              dataSource={recentProblems}
              locale={{ emptyText: "Tidak ada kendala operasional aktif" }}
              columns={[
                {
                  title: "Kendala",
                  dataIndex: "problemItem",
                  render: (item, row) => (
                    <div className="dashboard-table-primary">
                      <strong>{String(item || "Kendala operasional")}</strong>
                      <small>PIC: {String(row.pic || "—")}</small>
                    </div>
                  ),
                },
                {
                  title: "Durasi",
                  dataIndex: "menit",
                  width: 85,
                  align: "right",
                  render: (time) => (
                    <span className="font-semibold text-rose-600">{time || 0} min</span>
                  ),
                },
                {
                  title: "Tipe",
                  dataIndex: "slOrDl",
                  width: 75,
                  align: "center",
                  render: (val) => <Tag color="default">{val || "DL"}</Tag>,
                },
                {
                  title: "Status",
                  dataIndex: "status",
                  width: 90,
                  align: "center",
                  render: (status) => (
                    <Tag
                      color={
                        status === "SOLVED" || status === "CLOSED" || status === "SELESAI"
                          ? "success"
                          : "error"
                      }
                      style={{ margin: 0 }}
                    >
                      {String(status || "OPEN")}
                    </Tag>
                  ),
                },
              ]}
            />
          </Card>
        </Col>
      </Row>
    </main>
  );
}
