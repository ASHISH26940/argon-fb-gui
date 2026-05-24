interface DockerStatusProps {
  message: string;
}

export function DockerStatus({ message }: DockerStatusProps) {
  if (!message) return null;

  return (
    <div className="p-3 bg-blue-50 border border-blue-200 rounded-md">
      <div className="flex items-center gap-2">
        <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <span className="text-sm text-blue-900">{message}</span>
      </div>
    </div>
  );
}
