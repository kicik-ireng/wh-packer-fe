"use client";

import React, { useEffect, useState, useCallback } from 'react';
import {
  Breadcrumb,
  Typography,
  Table,
  Tag,
  Button,
  Space,
  Modal,
  Select,
  message,
  Popconfirm,
  Badge,
} from 'antd';
import type { TableProps } from 'antd/es/table';
import {
  ReloadOutlined,
  ExportOutlined,
  CheckCircleOutlined,
  WarningOutlined,
  FileExclamationOutlined,
  DeleteOutlined,
} from '@ant-design/icons';
import { bffRequest } from '@/src/lib/client-api';
import ToolbarWrapper from '@/src/app/components/ToolbarWrapper';
import ButtonToolbar from '@/src/app/components/ButtonToolbar';
import { getColumnSearchProps } from '@/src/app/components/table/columnSearch';

export interface DiscrepancyRecord {
  id: number;
  date: string;
  prId: string;
  type: '2R' | '4R';
  supplierName: string;
  suratJalanNo: string;
  partNo: string;
  partName: string;
  qtySuratJalan: number;
  qtyDiterimaFisik: number;
  qtySelisih: number;
  discrepancyType: string;
  picInspector: string;
  notes?: string;
  status: 'OPEN' | 'RESOLVED' | 'CLAIMED';
  createdAt: string;
}

export default function IncomingDiscrepancyLogPage() {
  const [data, setData] = useState<DiscrepancyRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedItem, setSelectedItem] = useState<DiscrepancyRecord | undefined>(undefined);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await bffRequest<DiscrepancyRecord[] | { data: DiscrepancyRecord[] }>('incoming-discrepancy');
      const list = Array.isArray(res) ? res : res.data || [];
      setData(list);
    } catch (err: any) {
      message.error(err.message || 'Gagal mengambil data rekap selisih supplier');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleUpdateStatus = async (id: number, newStatus: string) => {
    try {
      await bffRequest(`incoming-discrepancy/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      message.success(`Status berhasil diperbarui menjadi ${newStatus}`);
      fetchData();
    } catch (err: any) {
      message.error(err.message || 'Gagal memperbarui status');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await bffRequest(`incoming-discrepancy/${id}`, { method: 'DELETE' });
      message.success('Catatan ketidaksesuaian berhasil dihapus');
      if (selectedItem?.id === id) setSelectedItem(undefined);
      fetchData();
    } catch (err: any) {
      message.error(err.message || 'Gagal menghapus');
    }
  };

  const columns: TableProps<DiscrepancyRecord>['columns'] = [
    {
      title: 'No PR',
      dataIndex: 'prId',
      key: 'prId',
      width: 130,
      sorter: (a, b) => a.prId.localeCompare(b.prId),
      ...getColumnSearchProps<DiscrepancyRecord>('prId', 'No PR'),
      render: (text) => <span className="font-mono font-bold text-blue-600">{text}</span>,
    },
    {
      title: 'Tipe',
      dataIndex: 'type',
      key: 'type',
      width: 80,
      render: (t) => <Tag color={t === '2R' ? 'blue' : 'purple'}>{t}</Tag>,
    },
    {
      title: 'Tanggal Incoming',
      dataIndex: 'date',
      key: 'date',
      width: 140,
      sorter: (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
      render: (d) => (d ? new Date(d).toLocaleDateString('id-ID', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }) : '-'),
    },
    {
      title: 'No Surat Jalan',
      dataIndex: 'suratJalanNo',
      key: 'suratJalanNo',
      width: 150,
      ...getColumnSearchProps<DiscrepancyRecord>('suratJalanNo', 'No Surat Jalan'),
      render: (s) => <span className="font-mono">{s || '-'}</span>,
    },
    {
      title: 'Supplier',
      dataIndex: 'supplierName',
      key: 'supplierName',
      width: 140,
      ...getColumnSearchProps<DiscrepancyRecord>('supplierName', 'Supplier'),
    },
    {
      title: 'Part No / OE',
      dataIndex: 'partNo',
      key: 'partNo',
      width: 140,
      ...getColumnSearchProps<DiscrepancyRecord>('partNo', 'Part No'),
    },
    {
      title: 'Part Name / Model',
      dataIndex: 'partName',
      key: 'partName',
      width: 150,
      ellipsis: true,
    },
    {
      title: 'Qty SJ',
      dataIndex: 'qtySuratJalan',
      key: 'qtySuratJalan',
      width: 95,
      align: 'right',
      render: (v) => v?.toLocaleString('id-ID'),
    },
    {
      title: 'Qty Fisik',
      dataIndex: 'qtyDiterimaFisik',
      key: 'qtyDiterimaFisik',
      width: 95,
      align: 'right',
      render: (v) => <span className="font-semibold">{v?.toLocaleString('id-ID')}</span>,
    },
    {
      title: 'Qty Selisih',
      dataIndex: 'qtySelisih',
      key: 'qtySelisih',
      width: 120,
      align: 'right',
      sorter: (a, b) => a.qtySelisih - b.qtySelisih,
      render: (val) => {
        if (val > 0) {
          return (
            <span style={{ color: '#dc2626', fontWeight: 700 }}>
              -{val.toLocaleString('id-ID')} pcs (Kurang)
            </span>
          );
        }
        if (val < 0) {
          return (
            <span style={{ color: '#2563eb', fontWeight: 700 }}>
              +{Math.abs(val).toLocaleString('id-ID')} pcs (Lebih)
            </span>
          );
        }
        return <span style={{ color: '#16a34a' }}>0 pcs (Sesuai)</span>;
      },
    },
    {
      title: 'Jenis Masalah',
      dataIndex: 'discrepancyType',
      key: 'discrepancyType',
      width: 130,
      render: (t) => {
        if (t === 'BARANG_KURANG') return <Tag color="error">Barang Kurang</Tag>;
        if (t === 'BARANG_RUSAK') return <Tag color="warning">Barang Cacat/Rusak</Tag>;
        if (t === 'SALAH_PART') return <Tag color="magenta">Salah Part</Tag>;
        return <Tag color="default">{t || 'Lainnya'}</Tag>;
      },
    },
    {
      title: 'PIC Inspector',
      dataIndex: 'picInspector',
      key: 'picInspector',
      width: 130,
    },
    {
      title: 'Keterangan',
      dataIndex: 'notes',
      key: 'notes',
      width: 180,
      ellipsis: true,
      render: (n) => n || '—',
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 110,
      render: (status, record) => {
        let color = 'default';
        if (status === 'OPEN') color = 'error';
        if (status === 'CLAIMED') color = 'warning';
        if (status === 'RESOLVED') color = 'success';

        return (
          <Select
            size="small"
            value={status}
            style={{ width: 105 }}
            onChange={(newVal) => handleUpdateStatus(record.id, newVal)}
          >
            <Select.Option value="OPEN">
              <Tag color="error" style={{ margin: 0 }}>OPEN</Tag>
            </Select.Option>
            <Select.Option value="CLAIMED">
              <Tag color="warning" style={{ margin: 0 }}>CLAIMED</Tag>
            </Select.Option>
            <Select.Option value="RESOLVED">
              <Tag color="success" style={{ margin: 0 }}>RESOLVED</Tag>
            </Select.Option>
          </Select>
        );
      },
    },
    {
      title: 'Aksi',
      key: 'actions',
      width: 80,
      fixed: 'right',
      align: 'center',
      render: (_, record) => (
        <Popconfirm
          title="Hapus data ketidaksesuaian ini?"
          onConfirm={() => handleDelete(record.id)}
          okText="Hapus"
          cancelText="Batal"
          okButtonProps={{ danger: true }}
        >
          <Button type="text" danger size="small" icon={<DeleteOutlined />} />
        </Popconfirm>
      ),
    },
  ];

  const totalOpen = data.filter((d) => d.status === 'OPEN').length;
  const totalShortagePcs = data
    .filter((d) => d.qtySelisih > 0)
    .reduce((sum, d) => sum + d.qtySelisih, 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div style={{ flexShrink: 0, marginBottom: 8 }}>
        <Breadcrumb
          items={[
            { title: 'Home' },
            { title: 'Incoming' },
            { title: 'Rekap Selisih Supplier (Pokayoke Log)' },
          ]}
        />
        <div className="flex items-center justify-between mt-1">
          <div>
            <Typography.Title level={4} style={{ margin: 0 }}>
              Rekam Jejak Ketidaksesuaian Incoming Supplier
            </Typography.Title>
            <Typography.Text type="secondary" style={{ fontSize: 13 }}>
              Audit trail barang datang yang kurang / cacat dari supplier untuk klaim vendor & pencegahan miss stock.
            </Typography.Text>
          </div>
          <Space size="middle">
            <Tag color={totalOpen > 0 ? 'red' : 'green'} style={{ fontSize: 13, padding: '4px 8px' }}>
              Pending Klaim: <strong>{totalOpen} Kasus</strong>
            </Tag>
            <Tag color="volcano" style={{ fontSize: 13, padding: '4px 8px' }}>
              Total Kurang: <strong>{totalShortagePcs.toLocaleString('id-ID')} pcs</strong>
            </Tag>
          </Space>
        </div>
      </div>

      <div style={{ flexShrink: 0 }}>
        <ToolbarWrapper>
          <ButtonToolbar
            title="Refresh"
            icon={<ReloadOutlined />}
            onClick={fetchData}
            loading={loading}
          />
        </ToolbarWrapper>
      </div>

      <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        <Table<DiscrepancyRecord>
          size="small"
          className="small-table"
          rowKey="id"
          columns={columns}
          dataSource={data}
          loading={loading}
          rowClassName={(record) => (selectedItem?.id === record.id ? 'ant-table-row-selected' : '')}
          onRow={(record) => ({
            onClick: () => setSelectedItem(selectedItem?.id === record.id ? undefined : record),
            style: { cursor: 'pointer' },
          })}
          pagination={{
            defaultPageSize: 15,
            pageSizeOptions: ['15', '25', '50', '100'],
            showSizeChanger: true,
            showTotal: (total, range) => `${range[0]}-${range[1]} dari ${total} catatan selisih`,
          }}
          scroll={{ x: 1600, y: 'calc(100vh - 330px)' }}
        />
      </div>
    </div>
  );
}

