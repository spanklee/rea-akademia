"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

// Изолира тежки или експериментални компоненти (напр. Three.js/WebGL),
// така че грешка в тях да покаже резервно съдържание, а не да счупи страницата.
interface Props {
  fallback: ReactNode;
  children: ReactNode;
  label?: string;
}
interface State {
  failed: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(`[ErrorBoundary${this.props.label ? `: ${this.props.label}` : ""}]`, error, info.componentStack);
    }
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
