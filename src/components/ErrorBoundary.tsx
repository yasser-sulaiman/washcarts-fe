import { Component, type ErrorInfo, type ReactNode } from 'react'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  err: Error | null
}

/* prototype safety net: a crash shows its message instead of a blank page */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { err: null }

  static getDerivedStateFromError(err: Error): ErrorBoundaryState {
    return { err }
  }

  componentDidCatch(err: Error, info: ErrorInfo) {
    console.error(err, info)
  }

  render() {
    if (!this.state.err) return this.props.children
    const err = this.state.err
    return (
      <div style={{ padding: 24, fontFamily: 'system-ui' }}>
        <h2>Something broke in the prototype</h2>
        <pre
          style={{
            whiteSpace: 'pre-wrap',
            fontSize: 13,
            background: '#f3f4f6',
            color: '#111',
            padding: 12,
            borderRadius: 12,
          }}
        >
          {String(err && err.message) + '\n\n' + String(err && err.stack)}
        </pre>
        <button
          style={{
            padding: '12px 18px',
            borderRadius: 99,
            border: 0,
            background: '#111',
            color: '#fff',
            fontSize: 16,
          }}
          onClick={() => {
            this.setState({ err: null })
            location.reload()
          }}
        >
          Try again
        </button>{' '}
        <button
          style={{
            padding: '12px 18px',
            borderRadius: 99,
            border: '1px solid #ccc',
            background: '#fff',
            color: '#111',
            fontSize: 16,
          }}
          onClick={() => {
            try {
              localStorage.removeItem('wc-app-store')
            } catch {
              /* storage unavailable */
            }
            window.location.assign('/')
            window.location.reload()
          }}
        >
          Reset prototype data
        </button>
      </div>
    )
  }
}
