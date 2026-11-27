"use client";

import React, { useState } from 'react';
import {
  Modal,
  message,
  Upload as AntdUpload,
  Button,
  Alert,
  Space,
  Divider,
  Typography,
} from 'antd';
import {
  InboxOutlined,
  DownloadOutlined,
  CheckCircleOutlined,
  AuditOutlined,
  FileExcelOutlined,
} from '@ant-design/icons';
import { bffRequest } from '@/src/lib/client-api';
import { withBasePath } from '@/src/lib/base-path';

const { Text } = Typography;

interface ModalStockAdjustSOProps {
  open: boolean;
  onCancel: () => void;
  onSuccess: () => void;
}

export default function ModalStockAdjustSO({
  open,
  onCancel,
  onSuccess,
}: ModalStockAdjustSOProps) {
  const [fileList, setFileList] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);
  const [resultSummary, setResultSummary] = useState<{
    count2r: number;
    count4r: number;
    totalUpdated: number;
    message: string;
  } | null>(null);

  const handleDownloadTemplate = () => {
    window.open(withBasePath('/api/proxy/stock/export/all'), '_blank');
  };

  const handleUpload = async () => {
    if (fileList.length === 0) {
      message.warning('Pilih file Excel hasil Stock Opname terlebih dahulu');
      return;
    }

    const formData = new FormData();
    formData.append('file', fileList[0]);

    setUploading(true);
    setResultSummary(null);

    try {
      const res = await bffRequest<any>('stock/upload/adjust-all', {
        method: 'POST',
        body: formData,
      });

      message.success(res?.message || 'Stock Opname berhasil di-adjust ke database!');
      setResultSummary({
        count2r: res?.count2r || 0,
        count4r: res?.count4r || 0,
        totalUpdated: res?.totalUpdated || 0,
        message: res?.message || 'Berhasil memperbarui stok di database.',
      });
      setFileList([]);
      onSuccess();
    } catch (err: any) {
      message.error(err.message || 'Gagal memproses penyesuaian stok dari file Excel');
    } finally {
      setUploading(false);
    }
  };

  const handleClose = () => {
    setFileList([]);
    setResultSummary(null);
    onCancel();
  };

  return (
    <Modal
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <AuditOutlined style={{ color: '#1677ff', fontSize: 20 }} />
          <span style={{ fontWeight: 700 }}>
            Upload & Adjust Stock Opname (2R & 4R)
          </span>
        </div>
      }
      open={open}
      onOk={handleUpload}
      onCancel={handleClose}
      confirmLoading={uploading}
      okText="Sesuaikan Stok di Database"
      cancelText="Tutup"
      centered
      width={620}
      destroyOnClose
    >
      <div style={{ padding: '4px 0' }}>
        <Alert
          message="Penyesuaian Stok Massal saat Stock Opname (SO)"
          description={
            <div style={{ fontSize: 13, lineHeight: '1.5' }}>
              <p style={{ margin: '4px 0' }}>
                1. Anda dapat mengunduh seluruh master stok saat ini (Sheet <strong>'Stock 2R'</strong> dan Sheet <strong>'Stock 4R'</strong> dalam 1 file Excel).
              </p>
              <p style={{ margin: '4px 0' }}>
                2. Masukkan angka hasil perhitungan fisik pada kolom <strong>Total Stock</strong> dan nama <strong>Rack</strong>.
              </p>
              <p style={{ margin: '4px 0' }}>
                3. Unggah file kembali ke sini. Sistem akan langsung memperbarui stok di database MySQL dan mencatat mutasi riwayat penyesuaian (Stock Adjustment) secara otomatis.
              </p>
            </div>
          }
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
        />

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
          <Button
            icon={<DownloadOutlined />}
            onClick={handleDownloadTemplate}
            style={{ color: '#0958d9', borderColor: '#91caff' }}
          >
            Download Data Stok Lengkap (Excel 2R & 4R)
          </Button>
        </div>

        <AntdUpload.Dragger
          name="file"
          multiple={false}
          fileList={fileList}
          beforeUpload={(file) => {
            setFileList([file]);
            return false;
          }}
          onRemove={() => {
            setFileList([]);
            setResultSummary(null);
          }}
          accept=".xlsx,.xls"
          style={{ background: '#fafafa', borderRadius: 8 }}
        >
          <p className="ant-upload-drag-icon">
            <FileExcelOutlined style={{ fontSize: 42, color: '#1677ff' }} />
          </p>
          <p className="ant-upload-text" style={{ fontWeight: 600 }}>
            Klik atau seret file Excel hasil SO ke area ini
          </p>
          <p className="ant-upload-hint" style={{ fontSize: 12, color: '#64748b' }}>
            Mendukung file Excel gabungan (Sheet 'Stock 2R' & 'Stock 4R') maupun sheet per kategori.
          </p>
        </AntdUpload.Dragger>

        {resultSummary && (
          <Alert
            message={
              <Space>
                <CheckCircleOutlined style={{ color: '#16a34a' }} />
                <span style={{ fontWeight: 700, color: '#15803d' }}>
                  Penyesuaian Database Sukses!
                </span>
              </Space>
            }
            description={
              <div style={{ marginTop: 4, fontSize: 13 }}>
                <div>{resultSummary.message}</div>
                <div style={{ marginTop: 4, color: '#475569' }}>
                  • Part 2R diperbarui: <strong>{resultSummary.count2r} item</strong><br />
                  • Part 4R diperbarui: <strong>{resultSummary.count4r} item</strong>
                </div>
              </div>
            }
            type="success"
            showIcon={false}
            style={{ marginTop: 16 }}
          />
        )}
      </div>
    </Modal>
  );
}

