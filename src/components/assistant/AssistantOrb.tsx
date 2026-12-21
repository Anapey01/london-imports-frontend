/**
 * Miss London's mark: a glossy pearl with a slowly swirling core in the
 * brand colours. Used for the floating launcher and inside the chat.
 * Styles live in globals.css (.assistant-orb); motion stops under reduced motion.
 */
export default function AssistantOrb({ size = 56, still = false, className = '' }: { size?: number; still?: boolean; className?: string }) {
    return (
        <span
            aria-hidden
            className={`assistant-orb ${still ? 'assistant-orb--still' : ''} ${className}`}
            style={{ width: size, height: size }}
        >
            <span className="assistant-orb__core" />
            <span className="assistant-orb__core assistant-orb__core--b" />
            <span className="assistant-orb__shine" />
        </span>
    );
}
