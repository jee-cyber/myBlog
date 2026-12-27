import { useState } from 'react'
import { Button, Modal, Upload } from 'antd'
import { Check, ImagePlus, UploadCloud } from 'lucide-react'
import { imageUrl } from './store'

type Uploader = (file: File) => Promise<string>

export function UploadButton({ upload, onChange, primary }: {
  upload: Uploader
  onChange?: (name: string) => void
  primary?: boolean
}) {
  const [loading, setLoading] = useState(false)
  return <Upload accept="image/jpeg,image/png,image/webp" showUploadList={false} disabled={loading}
    beforeUpload={file => {
      setLoading(true)
      upload(file).then(name => onChange?.(name)).catch(() => {}).finally(() => setLoading(false))
      return false
    }}>
    <Button icon={<UploadCloud size={17}/>} type={primary ? 'primary' : 'default'} loading={loading}>上传图片</Button>
  </Upload>
}

export default function CoverPicker({ value, onChange, covers, upload }: {
  value: string
  onChange: (name: string) => void
  covers: string[]
  upload: Uploader
}) {
  const [open, show] = useState(false)
  function choose(name: string) {
    onChange(name)
    show(false)
  }
  return <>
    <button type="button" className="cover-picker" onClick={() => show(true)}>
      {value && <img src={imageUrl(value)} alt=""/>}
      <span><ImagePlus size={16}/>选择封面</span>
    </button>
    <Modal title="选择封面" open={open} width={690} onCancel={() => show(false)}
      footer={<UploadButton upload={upload} onChange={choose}/>}>
      <div className="cover-options">
        {covers.map(name => <button type="button" key={name} onClick={() => choose(name)} aria-pressed={value === name}>
          <img src={imageUrl(name)} alt={name}/>{value === name && <Check size={20}/>}
        </button>)}
      </div>
      <small>推荐 16:9。上传的图片会直接写入公开资源目录，即使没有保存文章。</small>
    </Modal>
  </>
}
