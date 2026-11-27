"use client";

import React from 'react';
import { Table, Button, Space, Popconfirm, Tag } from 'antd';
import type { TableProps } from 'antd/es/table';
import { EditOutlined, DeleteOutlined, AuditOutlined } from '@ant-design/icons';
import { getColumnSearchProps } from '@/src/app/components/table/columnSearch';
import GoldenArrowAction from '@/src/app/components/GoldenArrowAction';

export interface Incoming2r {
  id: number;
  prId: string;
  date: string;
  cust: string;
  segment: string;
  assyNo16: string;
  assyNo10: string;
  oeNo: string;
  model: string;
  EMIpartname: string;
  kpp: string;
  qtyPlan: number;
  qtyActual?: number;
  qtyDiterimaFisik?: number | null;
  hasDiscrepancy?: boolean;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
}

interface DataTableProps {
  data: Incoming2r[];
  loading: boolean;
  selectedKey?: number;
  onSelectRow: (record: Incoming2r | undefined) => void;
  onEdit: (record: Incoming2r) => void;
  onDelete: (id: number) => void;
  onVerifyDiscrepancy?: (record: Incoming2r) => void;
  canUpdate: boolean;
  canDelete: boolean;
}

export default function DataTable({
  data,
  loading,
  selectedKey,
  onSelectRow,
  onEdit,
  onDelete,
  onVerifyDiscrepancy,
  canUpdate,
  canDelete,
}: DataTableProps) {
  const columns: TableProps<Incoming2r>['columns'] = [
    {
      title: 'PR ID',
      dataIndex: 'prId',
      key: 'prId',
      width: 140,
      sorter: (a, b) => (a.prId || '').localeCompare(b.prId || ''),
      ...getColumnSearchProps<Incoming2r>('prId', 'PR ID'),
      render: (text, record) => (
        <Space size={6}>
          <GoldenArrowAction
            tooltip="Pilih / Detail Incoming 2R"
            onClick={() => onSelectRow(record)}
          />
          <span className="font-mono font-bold text-[#4C6A85]">{text}</span>
        </Space>
      ),
    },
    {
      title: 'Tanggal',
      dataIndex: 'date',
      key: 'date',
      width: 120,
      sorter: (a, b) => (a.date || '').localeCompare(b.date || ''),
      ...getColumnSearchProps<Incoming2r>((r) => (r.date ? new Date(r.date).toLocaleDateString('id-ID') : ''), 'Tanggal'),
      render: (text: string) => (text ? new Date(text).toLocaleDateString('id-ID') : '—'),
    },
    {
      title: 'Customer',
      dataIndex: 'cust',
      key: 'cust',
      width: 120,
      sorter: (a, b) => (a.cust || '').localeCompare(b.cust || ''),
      ...getColumnSearchProps<Incoming2r>('cust', 'Customer'),
      render: (text) => <Tag color="geekblue">{text}</Tag>,
    },
    {
      title: 'Model',
      dataIndex: 'model',
      key: 'model',
      width: 110,
      sorter: (a, b) => (a.model || '').localeCompare(b.model || ''),
      ...getColumnSearchProps<Incoming2r>('model', 'Model'),
    },
    {
      title: 'Assy No 16',
      dataIndex: 'assyNo16',
      key: 'assyNo16',
      width: 140,
      sorter: (a, b) => (a.assyNo16 || '').localeCompare(b.assyNo16 || ''),
      ...getColumnSearchProps<Incoming2r>('assyNo16', 'Assy 16'),
    },
    {
      title: 'OE No',
      dataIndex: 'oeNo',
      key: 'oeNo',
      width: 130,
      sorter: (a, b) => (a.oeNo || '').localeCompare(b.oeNo || ''),
      ...getColumnSearchProps<Incoming2r>('oeNo', 'OE No'),
    },
    {
      title: 'Part Name',
      dataIndex: 'EMIpartname',
      key: 'EMIpartname',
      width: 160,
      ellipsis: true,
      sorter: (a, b) => (a.EMIpartname || '').localeCompare(b.EMIpartname || ''),
      ...getColumnSearchProps<Incoming2r>('EMIpartname', 'Part Name'),
    },
    {
      title: 'Qty Plan (SJ)',
      dataIndex: 'qtyPlan',
      key: 'qtyPlan',
      width: 110,
      align: 'right',
      sorter: (a, b) => (a.qtyPlan || 0) - (b.qtyPlan || 0),
      render: (val: number) => <span className="font-semibold">{val?.toLocaleString('id-ID')}</span>,
    },
    {
      title: 'Qty Fisik Riil',
      key: 'qtyDiterimaFisik',
      width: 140,
      align: 'right',
      render: (_, record) => {
        const fisik = record.qtyDiterimaFisik;
        if (fisik === undefined || fisik === null) {
          return (
            <span style={{ color: '#94a3b8', fontSize: 12 }}>
              {record.qtyPlan?.toLocaleString('id-ID')} <Tag color="default">Belum Verif</Tag>
            </span>
          );
        }
        const diff = (record.qtyPlan || 0) - fisik;
        if (diff > 0) {
          return (
            <div>
              <span style={{ fontWeight: 700, color: '#dc2626' }}>{fisik.toLocaleString('id-ID')}</span>
              <br />
              <Tag color="error" style={{ fontSize: 10, padding: '0 4px' }}>Kurang {diff} pcs</Tag>
            </div>
          );
        }
        if (diff < 0) {
          return (
            <div>
              <span style={{ fontWeight: 700, color: '#2563eb' }}>{fisik.toLocaleString('id-ID')}</span>
              <br />
              <Tag color="processing" style={{ fontSize: 10, padding: '0 4px' }}>Lebih {Math.abs(diff)} pcs</Tag>
            </div>
          );
        }
        return (
          <div>
            <span style={{ fontWeight: 700, color: '#16a34a' }}>{fisik.toLocaleString('id-ID')}</span>
            <br />
            <Tag color="success" style={{ fontSize: 10, padding: '0 4px' }}>Sesuai</Tag>
          </div>
        );
      },
    },
    {
      title: 'Qty Actual',
      dataIndex: 'qtyActual',
      key: 'qtyActual',
      width: 100,
      align: 'right',
      sorter: (a, b) => (a.qtyActual || 0) - (b.qtyActual || 0),
      render: (val: number) => (
        <span className="font-semibold text-emerald-600">{val ? val.toLocaleString('id-ID') : '0'}</span>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 110,
      filters: [
        { text: 'PENDING', value: 'PENDING' },
        { text: 'APPROVED', value: 'APPROVED' },
        { text: 'REJECTED', value: 'REJECTED' },
      ],
      onFilter: (value, record) => record.status === value,
      render: (status: string) => {
        let color = 'default';
        if (status === 'APPROVED') color = 'success';
        if (status === 'REJECTED') color = 'error';
        if (status === 'PENDING') color = 'warning';
        return <Tag color={color}>{status}</Tag>;
      },
    },
    {
      title: 'Aksi',
      key: 'actions',
      width: 110,
      fixed: 'right',
      align: 'center',
      render: (_, record) => (
        <Space size="small">
          <Button
            type="text"
            size="small"
            icon={<AuditOutlined style={{ color: '#0284c7' }} />}
            onClick={(e) => {
              e.stopPropagation();
              onVerifyDiscrepancy?.(record);
            }}
            title="Verifikasi Fisik / Catat Ketidaksesuaian"
          />
          {canUpdate && (
            <Button
              type="text"
              size="small"
              icon={<EditOutlined style={{ color: '#d97706' }} />}
              onClick={(e) => {
                e.stopPropagation();
                onEdit(record);
              }}
              title="Edit"
            />
          )}
          {canDelete && (
            <Popconfirm
              title="Hapus data incoming?"
              description={`Yakin ingin menghapus PR ${record.prId}?`}
              okText="Hapus"
              okButtonProps={{ danger: true }}
              cancelText="Batal"
              onConfirm={(e) => {
                e?.stopPropagation();
                onDelete(record.id);
              }}
            >
              <Button
                type="text"
                danger
                size="small"
                icon={<DeleteOutlined />}
                onClick={(e) => e.stopPropagation()}
                title="Hapus"
              />
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      <Table<Incoming2r>
        size="small"
        className="small-table"
        rowKey="id"
        columns={columns}
        dataSource={data}
        loading={loading}
        rowClassName={(record) => (selectedKey === record.id ? 'ant-table-row-selected' : '')}
        rowSelection={{
          type: 'radio',
          selectedRowKeys: selectedKey ? [selectedKey] : [],
          onChange: (keys, rows) => {
            onSelectRow(rows[0]);
          },
        }}
        onRow={(record) => ({
          onClick: () => {
            onSelectRow(selectedKey === record.id ? undefined : record);
          },
          onDoubleClick: () => {
            if (canUpdate) onEdit(record);
          },
          style: { cursor: 'pointer' },
        })}
        pagination={{
          defaultPageSize: 15,
          pageSizeOptions: ['15', '25', '50', '100'],
          showSizeChanger: true,
          showTotal: (total, range) => `${range[0]}-${range[1]} dari ${total} data`,
        }}
        scroll={{ x: 1350, y: 'calc(100vh - 330px)' }}
      />
    </div>
  );
}
