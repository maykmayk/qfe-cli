export function Button({ label }: { label: string }) {
  return (
    <button
      style={{
        background: "#4f46e5",
        color: "white",
        border: "none",
        padding: "0.5rem 1rem",
        borderRadius: "0.5rem",
      }}
    >
      {label}
    </button>
  );
}
