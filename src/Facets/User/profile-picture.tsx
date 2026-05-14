import { UserRound } from 'lucide-react';
import { useRef, useEffect, useState } from 'react';
import { useSupabase } from '../../context/supabaseContext';

type ProfilePictureProps = {
    imageUrl: string | null | undefined;
    setImageUrl?: (url: string) => void;
    readonly?: boolean;
    size?: 'sm' | 'md' | 'lg';
};

const sizeMap = {
    sm: 'h-6 w-6 sm:h-10 sm:w-10',
    md: 'h-12 w-12 sm:h-16 sm:w-16',
    lg: 'h-24 w-24 sm:h-30 sm:w-30',
};

/**
 * ProfilePicture component displays a user's profile image with optional editing capabilities.
 *
 * @component
 * @param {ProfilePictureProps} props - The props for the ProfilePicture component.
 * @param {string | null | undefined} props.imageUrl - The URL of the profile image to display.
 * @param {(url: string) => void} [props.setImageUrl] - Optional callback to update the profile image URL after selection and processing.
 * @param {boolean} [props.readonly=true] - If true, disables image upload functionality and makes the component non-interactive.
 * @param {'sm' | 'md' | 'lg'} [props.size='md'] - The size of the profile picture (small, medium, or large).
 *
 * @example
 * ```tsx
 * <ProfilePicture
 *   imageUrl={user.profileImage}
 *   setImageUrl={handleImageUpdate}
 *   readonly={false}
 *   size="lg"
 * />
 * ```
 *
 * @remarks
 * - Allows users to upload a new image if `readonly` is false.
 * - Uploaded images are cropped to a square and resized to a maximum of 720x720 pixels.
 * - Displays a default icon if no image is provided.
 */

export function ProfilePicture({
    imageUrl,
    setImageUrl,
    readonly = true,
    size = 'md',
}: ProfilePictureProps) {
    const supabase = useSupabase();
    const inputRef = useRef<HTMLInputElement>(null);
    const [displayUrl, setDisplayUrl] = useState<string | null>(null);

    // Generate signed URL from file path
    useEffect(() => {
        let mounted = true;

        const getSignedUrl = async () => {
            if (!imageUrl) {
                setDisplayUrl(null);
                return;
            }

            // If it's a data URI (from cropping), use it directly
            if (imageUrl.startsWith('data:')) {
                setDisplayUrl(imageUrl);
                return;
            }

            // It's a file path - generate signed URL
            try {
                const { data, error } = await supabase.storage
                    .from('profile-pictures')
                    .createSignedUrl(imageUrl, 3600); // 1 hour expiry

                if (error) throw error;

                if (mounted && data?.signedUrl) {
                    setDisplayUrl(data.signedUrl);
                }
            } catch (error) {
                console.error('Error generating signed URL:', error);
                if (mounted) setDisplayUrl(null);
            }
        };

        getSignedUrl();

        return () => {
            mounted = false;
        };
    }, [imageUrl, supabase]);

    const handleClick = () => {
        if (!readonly && inputRef.current) {
            inputRef.current.click();
        }
    };


    // Crop to square and resize to max 720x720
    const cropAndResizeImage = (src: string, callback: (dataUrl: string) => void) => {
        const img = new window.Image();
        img.onload = () => {
            const minSide = Math.min(img.width, img.height);
            const sx = (img.width - minSide) / 2;
            const sy = (img.height - minSide) / 2;
            const maxSize = 720;
            const targetSize = Math.min(minSide, maxSize);
            const canvas = document.createElement('canvas');
            canvas.width = targetSize;
            canvas.height = targetSize;
            const ctx = canvas.getContext('2d');
            if (ctx) {
                ctx.drawImage(
                    img,
                    sx,
                    sy,
                    minSide,
                    minSide,
                    0,
                    0,
                    targetSize,
                    targetSize
                );
                callback(canvas.toDataURL('image/png'));
            }
        };
        img.src = src;
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file && setImageUrl) {
            if (!['image/jpeg', 'image/png'].includes(file.type)) return;
            const reader = new FileReader();
            reader.onload = (ev) => {
                if (typeof ev.target?.result === 'string') {
                    cropAndResizeImage(ev.target.result, setImageUrl);
                }
            };
            reader.readAsDataURL(file);
        }
    };

    return (
        <div
            className={`relative inline-block flex-shrink-0 rounded-lg overflow-hidden bg-background shadow ${sizeMap[size]} ${!readonly ? 'cursor-pointer hover:opacity-80' : ''}`}
            onClick={handleClick}
            aria-label="profile picture"
        >
            {displayUrl ? (
                <img
                    src={displayUrl}
                    alt="profile picture"
                    className={`w-full h-full 'rounded-lg`}
                />
            ) : (
                <div className="flex items-center justify-center w-full h-full">
                    <UserRound className="text-text-muted w-2/3 h-2/3" />
                </div>
            )}
            {/* Hidden file input for upload, only rendered if not readonly */}
            {!readonly && (
                <input
                    ref={inputRef}
                    type="file"
                    accept="image/jpeg,image/png"
                    className="invisible"
                    onChange={handleChange}
                    tabIndex={-1}
                />
            )}
        </div>
    );
};