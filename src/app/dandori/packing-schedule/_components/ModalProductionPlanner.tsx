"use client";

import React, { useState, useEffect } from 'react';
import {
  Modal,
  Form,
  Select,
  InputNumber,
  Input,
  Button,
  DatePicker,
  Card,
  Space,
  Alert,
  Descriptions,
  Tag,
  Divider,
  message,
  Typography,
} from 'antd';
import {
  SplitCellsOutlined,
  PlusOutlined,
  MinusCircleOutlined,
  CheckCircleOutlined,
  WarningOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { bffRequest } from '@/src/lib/client-api';

const { Text } = Typography;

export interface AvailableIncomingItem {
  id: number;
  prId: string;
  type: '2R' | '4R';
  customer?: string;
  model?: string;
  oeNo?: string;
  assyNo16?: string;
  qtySuratJalan: number;
  qtyDiterimaFisik?: number | null;
  effectiveQty: number;
  hasDiscrepancy?: boolean;
  totalAllocated: number;
  remainingQty: number;
  allocatedLines: string[];
}

interface Manpower {
  id: number;
  name: string;
}

interface ModalProductionPlannerProps {
  open: boolean;
  onCancel: () => void;
  onSuccess: () => void;
  selectedDate: dayjs.Dayjs;
  manpowerList: Manpower[];
}

export default function ModalProductionPlanner({
  open,
  onCancel,
  onSuccess,
  selectedDate,
  manpowerList,
}: ModalProductionPlannerProps) {
  const [form] = Form.useForm();
  const [availableList, setAvailableList] = useState<AvailableIncomingItem[]>([]);
  const [selectedPR, setSelectedPR] = useState<AvailableIncomingItem | null>(null);
  const [loadingIncoming, setLoadingIncoming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [allocations, setAllocations] = useState<
    { lineNo: string; shift: string; qtyPlan: number; pic1Id?: number; notes?: string }[]
  >([{ lineNo: '1', shift: 'Shift 1', qtyPlan: 0 }]);

  // Load available incoming siap produksi
  useEffect(() => {
    if (open) {
      setLoadingIncoming(true);
      bffRequest<any>('dandori-schedule/available-incoming')
        .then((res) => {
          const items: AvailableIncomingItem[] = res?.allItems || [];
          setAvailableList(items);
          if (items.length > 0 && !selectedPR) {
            handleSelectPR(items[0].prId, items);
          }
        })
        .catch((err) => {
          console.error('Gagal mengambil incoming siap produksi:', err);
          message.error('Gagal memuat data incoming untuk Production Planner');
        })
        .finally(() => setLoadingIncoming(false));
    } else {
      setSelectedPR(null);
      form.resetFields();
    }
  }, [open]);

  const handleSelectPR = (prId: string, listToSearch = availableList) => {
    const found = listToSearch.find((item) => item.prId === prId);
    if (found) {
      setSelectedPR(found);
      const initialQty = found.remainingQty > 0 ? found.remainingQty : 0;
      setAllocations([{ lineNo: '1', shift: 'Shift 1', qtyPlan: initialQty }]);
      form.setFieldsValue({
        prId: found.prId,
        allocations: [{ lineNo: '1', shift: 'Shift 1', qtyPlan: initialQty }],
      });
    }
  };

  const handleValuesChange = (_: any, allValues: any) => {
    if (allValues.allocations) {
      setAllocations(allValues.allocations);
    }
  };

  const totalAllocatedPlan = allocations.reduce(
    (sum, a) => sum + (Number(a?.qtyPlan) || 0),
    0
  );
  const maxAvailable = selectedPR?.remainingQty || 0;
  const isOverAllocated = totalAllocatedPlan > maxAvailable;
  const sisaRemaining = maxAvailable - totalAllocatedPlan;

  const handleSetFullOneLine = (lineNo: string) => {
    if (!selectedPR) return;
    const newAlloc = [{ lineNo, shift: 'Shift 1', qtyPlan: selectedPR.remainingQty }];
    setAllocations(newAlloc);
    form.setFieldsValue({ allocations: newAlloc });
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      if (!selectedPR) {
        message.warning('Pilih PR Incoming terlebih dahulu');
        return;
      }

      if (totalAllocatedPlan <= 0) {
        message.warning('Total alokasi Qty Plan harus lebih dari 0 pcs');
        return;
      }

      if (isOverAllocated) {
        message.error(
          `POKAYOKE: Total alokasi (${totalAllocatedPlan} pcs) melebihi sisa fisik PR yang tersedia (${maxAvailable} pcs)!`
        );
        return;
      }

      setSubmitting(true);
      const payload = {
        prId: selectedPR.prId,
        type: selectedPR.type,
        scheduleDate: (values.scheduleDate || selectedDate).format('YYYY-MM-DD'),
        allocations: values.allocations.map((a: any) => ({
          lineNo: a.lineNo,
          shift: a.shift || 'Shift 1',
          qtyPlan: Number(a.qtyPlan),
          pic1Id: a.pic1Id || null,
          notes: a.notes || null,
        })),
      };

      await bffRequest('dandori-schedule/plan-split', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      message.success(
        `Berhasil! PR ${selectedPR.prId} telah dialokasikan ke ${values.allocations.length} Line produksi.`
      );
      onSuccess();
    } catch (err: any) {
      message.error(err.message || 'Gagal memproses Production Planner');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <SplitCellsOutlined style={{ color: '#0ea5e9', fontSize: 22 }} />
          <div>
            <span style={{ fontSize: 16, fontWeight: 700 }}>
              Production Planner (Alokasi PR ke Line Produksi)
            </span>
            <div style={{ fontSize: 12, fontWeight: 400, color: '#64748b' }}>
              Bagi PR Incoming secara penuh ke 1 line atau di-split ke beberapa line sesuai kapasitas mesin & MP
            </div>
          </div>
        </div>
      }
      open={open}
      onCancel={onCancel}
      onOk={handleSubmit}
      okText="Simpan Rencana Produksi (Kunci Line)"
      okButtonProps={{ disabled: isOverAllocated || totalAllocatedPlan === 0 }}
      cancelText="Batal"
      confirmLoading={submitting}
      width={780}
      destroyOnClose
    >
      <div style={{ padding: '4px 0' }}>
        <Form
          form={form}
          layout="vertical"
          onValuesChange={handleValuesChange}
          initialValues={{
            scheduleDate: selectedDate,
            allocations: [{ lineNo: '1', shift: 'Shift 1', qtyPlan: 0 }],
          }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Form.Item
              name="scheduleDate"
              label="Tanggal Rencana Produksi"
              rules={[{ required: true, message: 'Pilih tanggal produksi' }]}
            >
              <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
            </Form.Item>

            <Form.Item
              name="prId"
              label="Pilih PR Incoming Siap Produksi"
              rules={[{ required: true, message: 'Pilih nomor PR' }]}
            >
              <Select
                showSearch
                loading={loadingIncoming}
                placeholder="Cari PR ID / Part / Model"
                optionFilterProp="label"
                onChange={(val) => handleSelectPR(val)}
                options={availableList.map((item) => ({
                  value: item.prId,
                  label: `${item.prId} [${item.type}] - ${item.model || item.oeNo || 'Part'} (Sisa Fisik: ${item.remainingQty} pcs)`,
                }))}
              />
            </Form.Item>
          </div>

          {selectedPR && (
            <Card
              size="small"
              style={{
                background: '#f1f5f9',
                borderColor: '#cbd5e1',
                marginBottom: 16,
              }}
            >
              <Descriptions size="small" column={3}>
                <Descriptions.Item label="PR ID">
                  <span style={{ fontWeight: 700, color: '#0284c7' }}>{selectedPR.prId}</span>
                </Descriptions.Item>
                <Descriptions.Item label="Tipe">
                  <Tag color={selectedPR.type === '2R' ? 'blue' : 'purple'}>{selectedPR.type}</Tag>
                </Descriptions.Item>
                <Descriptions.Item label="Customer">
                  {selectedPR.customer || '—'}
                </Descriptions.Item>
                <Descriptions.Item label="Model">
                  {selectedPR.model || '—'}
                </Descriptions.Item>
                <Descriptions.Item label="Part OE No">
                  <span className="font-mono">{selectedPR.oeNo || '—'}</span>
                </Descriptions.Item>
                <Descriptions.Item label="Assy 16">
                  <span className="font-mono">{selectedPR.assyNo16 || '—'}</span>
                </Descriptions.Item>
                <Descriptions.Item label="Qty Fisik Riil">
                  <span style={{ fontWeight: 600 }}>{selectedPR.effectiveQty?.toLocaleString('id-ID')} pcs</span>
                  {selectedPR.hasDiscrepancy && (
                    <Tag color="error" style={{ marginLeft: 4, fontSize: 10 }}>Ada Selisih Fisik</Tag>
                  )}
                </Descriptions.Item>
                <Descriptions.Item label="Sudah Di-Plan">
                  <span style={{ color: '#0284c7' }}>{selectedPR.totalAllocated?.toLocaleString('id-ID')} pcs</span>
                </Descriptions.Item>
                <Descriptions.Item label="Sisa Siap Alokasi">
                  <span style={{ fontWeight: 700, color: '#16a34a', fontSize: 14 }}>
                    {selectedPR.remainingQty?.toLocaleString('id-ID')} pcs
                  </span>
                </Descriptions.Item>
              </Descriptions>

              {selectedPR.allocatedLines.length > 0 && (
                <div style={{ marginTop: 6, fontSize: 12, color: '#475569' }}>
                  ℹ️ PR ini sebelumnya sudah dialokasikan di: <strong>Line {selectedPR.allocatedLines.join(', Line ')}</strong>
                </div>
              )}
            </Card>
          )}

          {/* Quick Actions */}
          {selectedPR && (
            <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 13, color: '#64748b', fontWeight: 600 }}>Tombol Cepat:</span>
              <Button
                size="small"
                onClick={() => handleSetFullOneLine('1')}
              >
                Full Line 1 ({selectedPR.remainingQty} pcs)
              </Button>
              <Button
                size="small"
                onClick={() => handleSetFullOneLine('2')}
              >
                Full Line 2 ({selectedPR.remainingQty} pcs)
              </Button>
              <Button
                size="small"
                onClick={() => handleSetFullOneLine('3')}
              >
                Full Line 3 ({selectedPR.remainingQty} pcs)
              </Button>
            </div>
          )}

          <Divider style={{ margin: '12px 0' }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: '#334155' }}>
              Pembagian Line Produksi & Manpower PIC (Split Alokasi)
            </span>
          </Divider>

          <Form.List name="allocations">
            {(fields, { add, remove }) => (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {fields.map(({ key, name, ...restField }, index) => (
                  <div
                    key={key}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      background: '#fafafa',
                      padding: '8px 12px',
                      borderRadius: 6,
                      border: '1px solid #e2e8f0',
                    }}
                  >
                    <div style={{ width: 100 }}>
                      <Form.Item
                        {...restField}
                        name={[name, 'lineNo']}
                        rules={[{ required: true, message: 'Line!' }]}
                        style={{ marginBottom: 0 }}
                      >
                        <Select placeholder="Line">
                          {[1, 2, 3, 4, 5, 6, 7, 8].map((l) => (
                            <Select.Option key={l} value={l.toString()}>
                              Line {l}
                            </Select.Option>
                          ))}
                        </Select>
                      </Form.Item>
                    </div>

                    <div style={{ width: 110 }}>
                      <Form.Item
                        {...restField}
                        name={[name, 'shift']}
                        initialValue="Shift 1"
                        style={{ marginBottom: 0 }}
                      >
                        <Select>
                          <Select.Option value="Shift 1">Shift 1</Select.Option>
                          <Select.Option value="Shift 2">Shift 2</Select.Option>
                          <Select.Option value="Shift 3">Shift 3</Select.Option>
                        </Select>
                      </Form.Item>
                    </div>

                    <div style={{ width: 140 }}>
                      <Form.Item
                        {...restField}
                        name={[name, 'qtyPlan']}
                        rules={[{ required: true, message: 'Qty!' }]}
                        style={{ marginBottom: 0 }}
                      >
                        <InputNumber
                          style={{ width: '100%' }}
                          placeholder="Target Pcs"
                          min={1}
                        />
                      </Form.Item>
                    </div>

                    <div style={{ flex: 1 }}>
                      <Form.Item
                        {...restField}
                        name={[name, 'pic1Id']}
                        style={{ marginBottom: 0 }}
                      >
                        <Select
                          showSearch
                          placeholder="PIC Manpower (Opsional)"
                          optionFilterProp="label"
                          allowClear
                          options={manpowerList.map((m) => ({
                            value: m.id,
                            label: m.name,
                          }))}
                        />
                      </Form.Item>
                    </div>

                    {fields.length > 1 && (
                      <MinusCircleOutlined
                        style={{ color: '#ef4444', fontSize: 18, cursor: 'pointer' }}
                        onClick={() => remove(name)}
                      />
                    )}
                  </div>
                ))}

                <Button
                  type="dashed"
                  onClick={() => add({ lineNo: '2', shift: 'Shift 1', qtyPlan: 0 })}
                  block
                  icon={<PlusOutlined />}
                  style={{ marginTop: 4 }}
                >
                  + Tambah Split ke Line Lain (Bagi PR Ini)
                </Button>
              </div>
            )}
          </Form.List>

          {/* Pokayoke Realtime Allocation Summary */}
          <div style={{ marginTop: 16 }}>
            {isOverAllocated ? (
              <Alert
                message={
                  <Space>
                    <WarningOutlined style={{ color: '#ef4444' }} />
                    <span style={{ fontWeight: 700, color: '#dc2626' }}>
                      POKAYOKE: Total alokasi ({totalAllocatedPlan.toLocaleString('id-ID')} pcs) melebihi batas fisik PR ({maxAvailable.toLocaleString('id-ID')} pcs)!
                    </span>
                  </Space>
                }
                description={`Kelebihan alokasi: ${Math.abs(sisaRemaining).toLocaleString('id-ID')} pcs. Silakan sesuaikan target per line agar pas dengan sisa fisik.`}
                type="error"
                showIcon={false}
              />
            ) : totalAllocatedPlan > 0 ? (
              <Alert
                message={
                  <Space>
                    <CheckCircleOutlined style={{ color: '#16a34a' }} />
                    <span style={{ fontWeight: 600, color: '#15803d' }}>
                      Rencana Produksi Valid: Total {totalAllocatedPlan.toLocaleString('id-ID')} pcs dialokasikan ke {allocations.length} Line.
                    </span>
                  </Space>
                }
                description={
                  sisaRemaining > 0
                    ? `Masih tersisa ${sisaRemaining.toLocaleString('id-ID')} pcs dari PR ini yang dapat dialokasikan di jadwal berikutnya.`
                    : `Seluruh kuantitas fisik PR ini telah teralokasikan 100% tanpa sisa.`
                }
                type="success"
                showIcon={false}
              />
            ) : null}
          </div>
        </Form>
      </div>
    </Modal>
  );
}

