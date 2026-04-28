
import { useEffect, useState } from 'react';
import { PermissionType } from '@bear-behavior/types';
import { Card, Tag, ProfilePicture } from '@bear-behavior/ui';
import { headerBumpCtx, screenSizeCtx } from '../../context/bearContext';
import { supabaseCtx } from '../../context/supabaseContext';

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
 * ProfileCardAdmin displays a staff or user's profile in a styled card for admin views.
 *
 * @component
 * @param {ProfileCardFullProps} props - The props for the ProfileCardAdmin component.
 * @param {string} props.firstName - The first name of the profile.
 * @param {string} props.lastName - The last name of the profile.
 * @param {File | string | null} [props.profileImage] - Local image file for preview before upload, or a remote URL.
 * @param {(file: File | string | null) => void} [props.setProfileImage] - Callback to set image (file or url).
 * @param {string[]} props.tags - Array of tag IDs associated with the profile.
 * @param {boolean} [props.showTags] - If true, displays associated tags. Defaults to false.
 * @param {boolean} [props.imageReadOnly] - If true, the profile image is read-only. Defaults to true.
 * @param {string} [props.role] - The role of the staff (e.g. 'staff', 'admin', 'both').
 *
 * @example
 * ```tsx
 * <ProfileCardAdmin
 *   firstName="Jane"
 *   lastName="Doe"
 *   profilePictureUrl={url}
 *   profileImage={localFile}
 *   setProfileImage={setLocalFile}
 *   tags={["tag1", "tag2"]}
 *   showTags={true}
 *   imageReadOnly={false}
 *   role="admin"
 * />
 * ```
 *
 * @remarks
 * - Displays either a remote profile picture or a local preview if provided.
 * - Allows image selection if not read-only.
 * - Shows tags or role depending on props.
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
 * ProfileCard component displays a user's or staff's profile information in a styled card.
 *
 * @component
 * @param {ProfileCardProps} props - The props for the ProfileCard component.
 * @param {string} [props.id] - The id of the client or staff profile to fetch from Supabase. If not provided, shows a loading skeleton.
 * @param {boolean} [props.showTags] - If true and the profile is a client, displays associated tags. Defaults to false.
 * @param {boolean} [props.imageReadOnly] - If true, the profile image is read-only. Defaults to true.
 *
 * @example
 * ```tsx
 * <ProfileCard id="profile-id" showTags={true} imageReadOnly={false} />
 * ```
 *
 * @remarks
 * - Fetches profile data (client or staff) from Supabase using the provided id.
 * - For clients, can display tags if showTags is true.
 * - Uses the ProfilePicture and Tag components for display.
 * - Shows a loading skeleton while fetching or when id is not provided.
 */

export function ProfileCard({ id, showTags = false, imageReadOnly = true }: ProfileCardProps) {
    const supabase = supabaseCtx();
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
