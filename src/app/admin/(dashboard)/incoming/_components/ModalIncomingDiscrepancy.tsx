"use client";

import React, { useEffect, useState } from 'react';
import {
  Modal,
  Form,
  Input,
  InputNumber,
  Select,
  Alert,
  Descriptions,
  Tag,
  Space,
  Divider,
  message,
} from 'antd';
import {
  WarningOutlined,
  CheckCircleOutlined,
  InfoCircleOutlined,
  AuditOutlined,
} from '@ant-design/icons';
import { bffRequest } from '@/src/lib/client-api';
import { useVuteqSso } from '@vuteq/sso-client-react/react';

export interface IncomingItem {
  id: number;
  prId: string;
  type: '2R' | '4R';
  cust?: string;
  oeNo?: string;
  model?: string;
  assyNo16?: string;
  EMIpartname?: string;
  qtyPlan: number;
  qtyDiterimaFisik?: number | null;
  hasDiscrepancy?: boolean;
}

interface ModalIncomingDiscrepancyProps {
  open: boolean;
  item: IncomingItem | null;
  onCancel: () => void;
  onSuccess: () => void;
}

export default function ModalIncomingDiscrepancy({
  open,
  item,
  onCancel,
  onSuccess,
}: ModalIncomingDiscrepancyProps) {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [qtyFisik, setQtyFisik] = useState<number>(0);
  const { session } = useVuteqSso();

  const userName =
    (session as any)?.profile?.name ||
    (session as any)?.user?.name ||
    (session as any)?.user?.email ||
    (session?.attributes as any)?.FullName ||
    'Dandori Receiving';

  useEffect(() => {
    if (open && item) {
      const defaultFisik =
        item.qtyDiterimaFisik !== undefined && item.qtyDiterimaFisik !== null
          ? item.qtyDiterimaFisik
          : item.qtyPlan;
      setQtyFisik(defaultFisik);
      form.setFieldsValue({
        qtyDiterimaFisik: defaultFisik,
        suratJalanNo: '',
        discrepancyType: 'BARANG_KURANG',
        picInspector: userName,
        notes: '',
      });
    }
  }, [open, item, userName, form]);

  if (!item) return null;

  const qtySJ = item.qtyPlan || 0;
  const qtySelisih = qtySJ - (qtyFisik || 0); // Positif = Barang Kurang dari supplier

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setLoading(true);

      const payload = {
        prId: item.prId,
        type: item.type,
        date: new Date().toISOString(),
        supplierName: item.cust || 'Supplier Exedy',
        suratJalanNo: values.suratJalanNo?.trim() || `SJ-${item.prId}`,
        partNo: item.oeNo || item.assyNo16 || '-',
        partName: item.EMIpartname || item.model || '-',
        qtySuratJalan: qtySJ,
        qtyDiterimaFisik: Number(values.qtyDiterimaFisik),
        qtySelisih: qtySelisih,
        discrepancyType: qtySelisih > 0 ? values.discrepancyType : 'LAINNYA',
        picInspector: values.picInspector || userName,
        notes: values.notes || null,
        status: qtySelisih > 0 ? 'OPEN' : 'RESOLVED',
      };

      await bffRequest('incoming-discrepancy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      message.success(
        qtySelisih > 0
          ? `Verifikasi berhasil! Dicatat ketidaksesuaian kurang ${qtySelisih} pcs untuk PR ${item.prId}. Stok efektif diperbarui.`
          : `Verifikasi kedatangan PR ${item.prId} berhasil disimpan.`
      );
      onSuccess();
    } catch (err: any) {
      message.error(err.message || 'Gagal menyimpan ketidaksesuaian incoming');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <AuditOutlined style={{ color: '#1890ff', fontSize: 20 }} />
          <span>Verifikasi Kedatangan & Catat Ketidaksesuaian Fisik (Pokayoke Receiving)</span>
        </div>
      }
      open={open}
      onCancel={onCancel}
      onOk={handleSubmit}
      okText="Simpan & Update Fisik"
      cancelText="Batal"
      confirmLoading={loading}
      width={680}
      destroyOnClose
    >
      <div style={{ padding: '8px 0' }}>
        <Alert
          message="Pokayoke Pencegahan Miss Stock"
          description="Masukkan kuantitas fisik riil yang diterima dari supplier. Kuantitas fisik riil ini akan menjadi batas maksimal alokasi Dandori Production Planner sehingga stok di gudang dan lini packing tidak fiktif."
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
        />

        <Descriptions bordered size="small" column={2} style={{ marginBottom: 16 }}>
          <Descriptions.Item label="No PR (Incoming)">
            <span style={{ fontWeight: 600, color: '#1890ff' }}>{item.prId}</span>
          </Descriptions.Item>
          <Descriptions.Item label="Tipe Part">
            <Tag color={item.type === '2R' ? 'blue' : 'purple'}>{item.type}</Tag>
          </Descriptions.Item>
          <Descriptions.Item label="Customer / Supplier">
            {item.cust || '-'}
          </Descriptions.Item>
          <Descriptions.Item label="Model">
            {item.model || '-'}
          </Descriptions.Item>
          <Descriptions.Item label="Part No (OE / Assy)">
            {item.oeNo || item.assyNo16 || '-'}
          </Descriptions.Item>
          <Descriptions.Item label="Qty Surat Jalan (Dokumen)">
            <span style={{ fontWeight: 700, fontSize: 15 }}>
              {qtySJ.toLocaleString('id-ID')} pcs
            </span>
          </Descriptions.Item>
        </Descriptions>

        <Form form={form} layout="vertical">
          <div style={{ background: '#f8fafc', padding: 16, borderRadius: 8, border: '1px solid #e2e8f0', marginBottom: 16 }}>
            <Form.Item
              name="qtyDiterimaFisik"
              label={
                <span style={{ fontWeight: 600, fontSize: 14 }}>
                  Qty Diterima Fisik (Aktual Penghitungan Unboxing)
                </span>
              }
              rules={[
                { required: true, message: 'Harap masukkan kuantitas fisik diterima' },
                {
                  type: 'number',
                  min: 0,
                  message: 'Kuantitas fisik tidak boleh bernilai negatif',
                },
              ]}
              style={{ marginBottom: 8 }}
            >
              <InputNumber
                style={{ width: '100%', fontSize: 16 }}
                placeholder="Masukkan jumlah fisik yang dihitung"
                min={0}
                onChange={(val) => setQtyFisik(Number(val) || 0)}
              />
            </Form.Item>

            {/* Realtime Difference Indicator */}
            {qtySelisih > 0 ? (
              <Alert
                message={
                  <Space>
                    <WarningOutlined style={{ color: '#ef4444' }} />
                    <span style={{ fontWeight: 600, color: '#b91c1c' }}>
                      KETIDAKSESUAIAN: Barang Kurang dari Supplier sebanyak {qtySelisih.toLocaleString('id-ID')} pcs!
                    </span>
                  </Space>
                }
                description={`Dokumen Surat Jalan: ${qtySJ} pcs, Fisik Riil: ${qtyFisik} pcs. Data fisik riil (${qtyFisik} pcs) akan dicatat sebagai stok aktif untuk Planner.`}
                type="error"
                showIcon={false}
                style={{ marginTop: 8 }}
              />
            ) : qtySelisih < 0 ? (
              <Alert
                message={
                  <Space>
                    <InfoCircleOutlined style={{ color: '#3b82f6' }} />
                    <span style={{ fontWeight: 600, color: '#1d4ed8' }}>
                      Kelebihan Fisik: Fisik melebihi Surat Jalan sebanyak {Math.abs(qtySelisih).toLocaleString('id-ID')} pcs.
                    </span>
                  </Space>
                }
                type="info"
                showIcon={false}
                style={{ marginTop: 8 }}
              />
            ) : (
              <Alert
                message={
                  <Space>
                    <CheckCircleOutlined style={{ color: '#10b981' }} />
                    <span style={{ fontWeight: 600, color: '#047857' }}>
                      Sesuai: Jumlah fisik sama persis dengan Surat Jalan ({qtySJ} pcs).
                    </span>
                  </Space>
                }
                type="success"
                showIcon={false}
                style={{ marginTop: 8 }}
              />
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Form.Item
              name="suratJalanNo"
              label="No. Surat Jalan Supplier"
              rules={[
                {
                  required: qtySelisih !== 0,
                  message: 'Wajib diisi jika terdapat selisih untuk bukti klaim',
                },
              ]}
            >
              <Input placeholder="Contoh: SJ-2026/02/0019" />
            </Form.Item>

            <Form.Item
              name="discrepancyType"
              label="Jenis Ketidaksesuaian"
            >
              <Select>
                <Select.Option value="BARANG_KURANG">Barang Kurang (Shortage)</Select.Option>
                <Select.Option value="BARANG_RUSAK">Barang Rusak / Cacat</Select.Option>
                <Select.Option value="SALAH_PART">Salah Part / Labeling</Select.Option>
                <Select.Option value="LAINNYA">Lainnya / Catatan Khusus</Select.Option>
              </Select>
            </Form.Item>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Form.Item
              name="picInspector"
              label="PIC Pemeriksa / Inspector"
              rules={[{ required: true, message: 'Harap isi nama pemeriksa' }]}
            >
              <Input placeholder="Nama PIC Pemeriksa Dandori" />
            </Form.Item>

            <Form.Item
              name="notes"
              label="Catatan Tambahan (Kondisi Fisik / Box)"
            >
              <Input.TextArea
                rows={2}
                placeholder="Contoh: Segel kardus terbuka, part kurang 1 kantong isi 20 pcs"
              />
            </Form.Item>
          </div>
        </Form>
      </div>
    </Modal>
  );
}
