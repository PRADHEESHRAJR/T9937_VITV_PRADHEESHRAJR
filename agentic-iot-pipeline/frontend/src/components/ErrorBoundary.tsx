import React from 'react'

interface State { hasError: boolean; error: Error | null }

export default class ErrorBoundary extends React.Component<React.PropsWithChildren, State> {
  state: State = { hasError: false, error: null }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '100vh', background: '#09090b', color: '#e2e8f0',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 32
        }}>
          <div style={{
            background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.4)',
            borderRadius: 12, padding: 32, maxWidth: 700, width: '100%'
          }}>
            <h2 style={{ color: '#ef4444', marginTop: 0 }}>⚠️ React Crash — Error Details</h2>
            <p style={{ color: '#94a3b8', fontSize: 14 }}>
              The dashboard crashed. Copy the error below and share it to fix it:
            </p>
            <pre style={{
              background: '#000', color: '#f87171', padding: 16, borderRadius: 8,
              fontSize: 12, overflow: 'auto', whiteSpace: 'pre-wrap', wordBreak: 'break-all'
            }}>
              {this.state.error?.message}{'\n\n'}{this.state.error?.stack}
            </pre>
            <button
              onClick={() => this.setState({ hasError: false, error: null })}
              style={{
                marginTop: 16, padding: '8px 20px', background: 'rgba(245,158,11,0.2)',
                border: '1px solid rgba(245,158,11,0.4)', color: '#f59e0b',
                borderRadius: 8, cursor: 'pointer', fontSize: 14
              }}
            >
              Try Again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
