
import { useEffect, useState } from 'react';
import { PermissionType } from '@bear-behavior/types';
import { Card, Tag, ProfilePicture } from '@bear-behavior/ui';
import { headerBumpCtx, screenSizeCtx } from '../../context/bearContext';
import { useSupabase } from '../../context/supabaseContext';

type ProfileCardFullProps = {
    firstName: string;
    lastName: string;
    tags?: string[];
    showTags?: boolean;
    imageReadOnly?: boolean;
    role?: string; // For staff, e.g. 'staff', 'admin', 'both'
    profileImage?: File | string | null;
    setProfileImage?: (file: File | string | null) => void;
};

/**
 * Renders a profile card from explicit data props (no Supabase fetch).
 * Shows a `ProfilePicture`, the user's full name, and either their tags or role.
 * The card width adapts between mobile (full-width with header bump) and desktop (`w-[26rem]`).
 *
 * @param {string} firstName - First name of the profile
 * @param {string} lastName - Last name of the profile
 * @param {File | string | null} [profileImage] - Local `File` for a pre-upload preview, or a remote path/URL
 * @param {(file: File | string | null) => void} [setProfileImage] - Callback when the user selects a new image
 * @param {string[]} [tags] - Array of tag IDs to display when `showTags` is true
 * @param {boolean} [showTags=false] - Whether to render the tags row instead of the role label
 * @param {boolean} [imageReadOnly=false] - Disables image upload when true
 * @param {string} [role] - Role label shown when `showTags` is false (e.g. `"staff"`, `"admin"`, `"both"`)
 *
 * @example
 * ```tsx
 * <ProfileCardFull
 *   firstName="Jane"
 *   lastName="Doe"
 *   profileImage={localFile}
 *   setProfileImage={setFile}
 *   tags={["tag1"]}
 *   showTags
 *   imageReadOnly={false}
 *   role="admin"
 * />
 * ```
 */

export function ProfileCardFull({
    firstName,
    lastName,
    tags,
    showTags = false,
    imageReadOnly = false,
    role,
    profileImage,
    setProfileImage }: ProfileCardFullProps) {
    const size = screenSizeCtx();
    const headerBump = headerBumpCtx(true);
    let imageUrl: string | undefined;
    if (profileImage instanceof File) {
        imageUrl = URL.createObjectURL(profileImage);
    } else if (typeof profileImage === 'string') {
        imageUrl = profileImage;
    }
    return (
        <Card className={`${size < 1 ? headerBump : ''} flex flex-row rounded-lg items-start sm:w-[26rem]`}>
            <div className='flex items-center justify-center p-2 self-center'>
                <ProfilePicture
                    imageUrl={imageUrl}
                    size='md'
                    readonly={imageReadOnly}
                    setImageUrl={setProfileImage}
                />
                {/* If not readonly, allow image selection */}
            </div>

            <div className="flex flex-col w-full ml-2 mr-2 sm:ml-4 sm:mr-4 h-16 sm:h-20 overflow-hidden">
                {/* Top half: Name */}
                <div className="flex-1 min-w-0 flex border-b border-trim items-end sm:h-1/2 sm:min-h-[2.5rem]">
                    <span className="text-sm text-text sm:text-lg font-semibold block whitespace-nowrap">
                        {firstName} {lastName}
                    </span>
                </div>
                {/* Bottom half: Tags or Role */}
                <div
                    className="sm:h-1/2 sm:min-h-[2.5rem] flex flex-1 flex-col justify-center"
                >
                    {showTags && tags && tags.length > 0 ? (
                        <div className="max-h-12 overflow-y-auto scrollbar-hide flex flex-wrap gap-2 pt-1 pb-1">
                            {tags.map((tagId: string) => <Tag key={tagId} id={tagId} />)}
                        </div>
                    ) : (
                        <span className={
                            `italic ${!showTags && role === 'client' ? 'text-text-muted' :
                                role === 'staff' ? 'text-staff' :
                                    role === 'admin' ? 'text-admin' :
                                        role === 'both' ? 'text-both' :
                                            ''}`
                        }>
                            {role || 'client'}
                        </span>
                    )}
                </div>
            </div>
        </Card>
    );
};


type ProfileCardProps = {
    id?: string;
    showTags?: boolean;
    imageReadOnly?: boolean;
};

/**
 * Fetches a profile by `id` from Supabase (tries `client_profiles` first, then `staff_profiles`)
 * and renders a `ProfileCardFull`. Shows an animated skeleton while loading or when `id` is absent.
 *
 * @param {string} [id] - The client or staff profile UUID; omit to render a loading skeleton
 * @param {boolean} [showTags=false] - Whether to display associated client tags (ignored for staff)
 * @param {boolean} [imageReadOnly=true] - Disables image upload when true
 *
 * @example
 * ```tsx
 * <ProfileCard id={userId} showTags imageReadOnly={false} />
 * ```
 */

export function ProfileCard({ id, showTags = false, imageReadOnly = true }: ProfileCardProps) {
    const supabase = useSupabase();
    const size = screenSizeCtx();
    const headerBump = headerBumpCtx(true);
    const [profile, setProfile] = useState<null | (
        {
            type: 'client';
            first_name: string;
            last_name: string;
            profile_picture_url?: string;
        } | {
            type: 'staff';
            first_name: string;
            last_name: string;
            profile_picture_url?: string;
            broad_permission: PermissionType;
        }
    )>(null);
    const [tagIds, setTagIds] = useState<string[]>([]);

    useEffect(() => {
        let isMounted = true;
        const fetchProfile = async () => {
            if (id) {
                // Try client first
                const { data: clientData, error: clientError } = await supabase
                    .from('client_profiles')
                    .select('id, first_name, last_name, profile_picture_url')
                    .eq('id', id)
                    .maybeSingle();
                if (!clientError && clientData) {
                    if (isMounted) {
                        setProfile({
                            type: 'client',
                            first_name: clientData.first_name,
                            last_name: clientData.last_name,
                            profile_picture_url: clientData.profile_picture_url ?? undefined,
                        });
                    }
                    return;
                }
                // Try staff
                const { data: staffData, error: staffError } = await supabase
                    .from('staff_profiles')
                    .select('id, first_name, last_name, profile_picture_url, broad_permission')
                    .eq('id', id)
                    .maybeSingle();
                if (!staffError && staffData) {
                    if (isMounted) {
                        setProfile({
                            type: 'staff',
                            first_name: staffData.first_name,
                            last_name: staffData.last_name,
                            profile_picture_url: staffData.profile_picture_url ?? undefined,
                            broad_permission: staffData.broad_permission,
                        });
                    }
                }

            }
        };
        fetchProfile();
        return () => { isMounted = false; };
    }, [id, supabase]);

    useEffect(() => {
        if (profile && profile.type === 'client' && showTags) {
            const fetchTags = async () => {
                const { data: tagData, error: tagError } = await supabase
                    .from('client_tags')
                    .select('tag_id')
                    .eq('client_id', id);
                if (tagError) {
                    console.error("Error retrieving tag: ", tagError);
                } else if (tagData) {
                    setTagIds(tagData.map((row: { tag_id: string }) => row.tag_id));
                }
            };
            fetchTags();
        }
    }, [profile, showTags, id, supabase]);

    // Show skeleton loader if no id provided or while loading
    if (!id || !profile) {
        return (
            <Card className={`${size < 1 ? headerBump : ''} flex flex-row rounded-lg items-start sm:w-[26rem] animate-pulse`}>
                <div className='flex items-center justify-center p-2 self-center'>
                    <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-md bg-background" />
                </div>
                <div className="flex flex-col ml-2 mr-2 sm:ml-4 sm:mr-4 h-16 sm:h-20 overflow-hidden flex-1">
                    {/* Top half: Name skeleton */}
                    <div className="flex-1 min-w-0 flex items-end sm:h-1/2 sm:min-h-[2.5rem]">
                        <div className="h-5 sm:h-7 w-32 sm:w-40 rounded bg-text/20" />
                    </div>
                    {/* Bottom half: Role/Tags skeleton */}
                    <div className="sm:h-1/2 sm:min-h-[2.5rem] border-trim border-t flex flex-1 flex-col justify-center">
                        <div className="h-4 w-20 rounded bg-trim/40" />
                    </div>
                </div>
            </Card>
        );
    }

    return (
        <ProfileCardFull
            firstName={profile?.first_name ?? ''}
            lastName={profile?.last_name ?? ''}
            tags={tagIds}
            showTags={showTags}
            imageReadOnly={imageReadOnly}
            role={profile?.type == 'staff' ? profile.broad_permission : 'client'}
            profileImage={profile?.profile_picture_url}
        />
    )

};
