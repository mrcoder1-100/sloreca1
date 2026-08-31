export default function Splash() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center">
        <div
          className="w-16 h-16 mx-auto mb-4 rounded-xl flex items-center justify-center font-bold text-xl"
          style={{ background: "hsl(var(--emerald))", color: "hsl(var(--beige))" }}
        >
          S
        </div>
        <h1 className="text-2xl font-bold">Sloreca</h1>
        <p className="text-sm text-muted-foreground mt-2">Collaboration for distributed teams</p>
      </div>
    </div>
  );
}
