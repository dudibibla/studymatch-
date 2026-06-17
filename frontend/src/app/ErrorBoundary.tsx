import { Component, type ErrorInfo, type ReactNode } from "react";

type Props = { children: ReactNode };
type State = { hasError: boolean };

/**
 * Top-level safety net: a render error anywhere in the tree shows a recovery
 * screen instead of a blank white page.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // eslint-disable-next-line no-console
    console.error("Unhandled UI error:", error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div
        style={{
          minHeight: "60vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 16,
          textAlign: "center",
          padding: 24,
        }}
      >
        <h1 style={{ margin: 0 }}>Something went wrong</h1>
        <p style={{ maxWidth: 420, opacity: 0.8 }}>
          The page hit an unexpected error. Reloading usually fixes it.
        </p>
        <button
          type="button"
          onClick={() => {
            this.setState({ hasError: false });
            window.location.href = "/";
          }}
          style={{
            padding: "10px 22px",
            borderRadius: 999,
            border: "none",
            background: "#f6c75b",
            color: "#2b211b",
            fontWeight: 800,
            cursor: "pointer",
          }}
        >
          Back to home
        </button>
      </div>
    );
  }
}
