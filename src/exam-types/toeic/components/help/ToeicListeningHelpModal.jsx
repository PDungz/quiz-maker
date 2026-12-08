import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table'
import FULL_GUIDE from '@/assets/guides/toeic-listening/format.md?raw'

// FULL_GUIDE import từ 1 file .md thật qua ?raw — NGUỒN DUY NHẤT cho nội dung hướng dẫn (bao gồm
// cả playbook cho AI tạo audio/ảnh ở cuối file), dùng cả để copy-paste lẫn render ở đây qua
// react-markdown. Sửa nội dung thì sửa thẳng .md, không viết tay JSX riêng nữa (từng gây lệch nội
// dung giữa bản copy và bản hiển thị).
const markdownComponents = {
  table: props => <Table {...props} />,
  thead: props => <TableHeader {...props} />,
  tbody: props => <TableBody {...props} />,
  tr: props => <TableRow {...props} />,
  th: props => <TableHead {...props} />,
  td: props => <TableCell {...props} />,
  pre: props => <pre className="m-0 bg-muted border rounded-lg p-3 font-mono text-xs overflow-x-auto" {...props} />,
}

export default function ToeicListeningHelpModal({ onClose }) {
  const [copied, setCopied] = useState(false)
  const copyAll = async () => {
    try {
      await navigator.clipboard.writeText(FULL_GUIDE)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = FULL_GUIDE
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader className="flex-row items-center justify-between pr-8 min-w-0">
          <DialogTitle>🎧 Định dạng file đề TOEIC Listening</DialogTitle>
          <Button variant={copied ? 'default' : 'outline'} size="sm" onClick={copyAll}>
            {copied ? '✓ Đã copy toàn bộ' : '📋 Copy toàn bộ hướng dẫn'}
          </Button>
        </DialogHeader>

        <div className="flex flex-col gap-4 text-sm text-muted-foreground min-w-0 [&_h1]:text-base [&_h1]:font-semibold [&_h1]:text-foreground [&_h2]:font-semibold [&_h2]:text-foreground [&_h2]:mt-1 [&_strong]:text-foreground [&_p]:leading-relaxed [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5">
          <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
            {FULL_GUIDE}
          </ReactMarkdown>
        </div>
      </DialogContent>
    </Dialog>
  )
}
