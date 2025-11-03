import PosePlayer from './PosePlayer';

const VideoCard = ({ video, isExpanded, onToggle }) => {
  const { metrics } = video;

  // If metrics are not available yet, don't render the card
  if (!metrics) {
    return null;
  }

  // Format duration (seconds to MM:SS)
  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Format date
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  // Collapsed tile view
  if (!isExpanded) {
    return (
      <div
        onClick={onToggle}
        className="bg-dark-card rounded-lg shadow-md overflow-hidden cursor-pointer hover:shadow-lg transition-shadow flex items-center p-4 gap-4 border border-dark-border"
      >
        {/* Thumbnail */}
        <img
          src={video.thumbnail}
          alt={video.name}
          className="w-24 h-16 object-cover rounded flex-shrink-0"
        />

        {/* Video Info */}
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-dark-text-primary truncate">{video.name}</h3>
          <div className="flex items-center gap-4 mt-1 text-sm text-dark-text-secondary">
            <span>{formatDate(video.uploadedAt)}</span>
            <span>•</span>
            <span>{formatDuration(video.duration)}</span>
          </div>
        </div>

        {/* Expand Icon */}
        <svg
          className="w-6 h-6 text-dark-text-muted flex-shrink-0"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </div>
    );
  }

  // Expanded full view
  return (
    <div className="bg-dark-card rounded-2xl shadow-lg overflow-hidden border border-dark-border">
      {/* Header Section */}
      <div className="px-5 pt-5 pb-3 border-b border-white/5">
        <button
          onClick={onToggle}
          className="text-dark-text-muted text-sm mb-1 hover:text-dark-text-secondary transition-colors flex items-center gap-1"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </button>
        <h2 className="text-lg font-semibold text-dark-text-primary">Run Analysis</h2>
        <p className="text-sm text-dark-text-muted">
          {formatDate(video.uploadedAt)} • {video.location || 'Skiing Location'}
        </p>
      </div>

      {/* Video Player */}
      <PosePlayer url={video.url} name={video.name} />

      {/* Metrics Section */}
      <div className="p-6">
        {/* Performance Metrics */}
        <div className="grid grid-cols-3 gap-4 py-4 border-b border-white/5">
          <div className="text-center">
            <div className="text-2xl font-bold text-accent-blue">{metrics.speedKmh}</div>
            <div className="text-xs text-dark-text-muted">km/h</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-accent-green">{metrics.overall}</div>
            <div className="text-xs text-dark-text-muted">Overall Score</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-accent-purple">{metrics.technical}</div>
            <div className="text-xs text-dark-text-muted">Technical Score</div>
          </div>
        </div>

        {/* Strengths Section */}
        <div className="px-6 py-4 border-b border-white/5">
          <h3 className="text-accent-green font-semibold mb-2 flex items-center gap-1">
            <span className="text-lg">✅</span>
            Strengths
          </h3>
          <ul className="text-sm text-dark-text-secondary space-y-1">
            {metrics.positives.map((positive, index) => (
              <li key={index} className="flex items-start">
                <span className="text-accent-green mr-2 mt-0.5">•</span>
                {positive}
              </li>
            ))}
          </ul>
        </div>

        {/* Areas to Improve Section */}
        <div className="px-6 py-4">
          <h3 className="text-accent-orange font-semibold mb-2 flex items-center gap-1">
            <span className="text-lg">⚡</span>
            Areas to Improve
          </h3>
          <ul className="text-sm text-dark-text-secondary space-y-1">
            {metrics.improvements.map((improvement, index) => (
              <li key={index} className="flex items-start">
                <span className="text-accent-orange mr-2 mt-0.5">•</span>
                {improvement}
              </li>
            ))}
          </ul>
        </div>

      </div>
    </div>
  );
};

export default VideoCard;