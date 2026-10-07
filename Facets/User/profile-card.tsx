import { Card } from "../../ui/card";
import { ProfilePicture } from "./profile-picture";
import { headerBumpCtx, screenSizeCtx } from "../../context/bearContext";
import { SIZE } from "../../constants";

type ProfileCardFullProps = {
    firstName: string;
    lastName: string;
    tags?: React.ReactNode[];
    showTags?: boolean;
    imageReadOnly?: boolean;
    role?: string;
    profileImage?: File | string | null;
    setProfileImage?: (file: File | string | null) => void;
};

export function ProfileCardFull({
    firstName,
    lastName,
    tags,
    showTags = false,
    imageReadOnly = false,
    role,
    profileImage,
    setProfileImage,
}: ProfileCardFullProps) {
    const { size } = screenSizeCtx();
    const headerBump = headerBumpCtx(true);

    let imageUrl: string | undefined;
    if (profileImage instanceof File) {
        imageUrl = URL.createObjectURL(profileImage);
    } else if (typeof profileImage === "string") {
        imageUrl = profileImage;
    }

    return (
        <Card
            className={`${size < SIZE.SM ? headerBump : ""} flex flex-row rounded-lg items-start sm:w-[26rem]`}
        >
            <div className="flex items-center justify-center p-2 self-center">
                <ProfilePicture
                    imageUrl={imageUrl}
                    size="md"
                    readonly={imageReadOnly}
                    setImageUrl={setProfileImage}
                />
            </div>
            <div className="flex flex-col w-full ml-2 mr-2 sm:ml-4 sm:mr-4 h-16 sm:h-20 overflow-hidden">
                <div className="flex-1 min-w-0 flex border-b border-trim items-end sm:h-1/2 sm:min-h-[2.5rem]">
                    <span className="text-sm text-text sm:text-lg font-semibold block whitespace-nowrap">
                        {firstName} {lastName}
                    </span>
                </div>
                <div className="sm:h-1/2 sm:min-h-[2.5rem] flex flex-1 flex-col justify-center">
                    {showTags && tags && tags.length > 0 ? (
                        <div className="max-h-12 overflow-y-auto scrollbar-hide flex flex-wrap gap-2 pt-1 pb-1">
                            {tags}
                        </div>
                    ) : (
                        <span
                            className={`italic ${
                                !showTags && role === "client"
                                    ? "text-text-muted"
                                    : role === "staff"
                                      ? "text-staff"
                                      : role === "admin"
                                        ? "text-admin"
                                        : role === "both"
                                          ? "text-both"
                                          : ""
                            }`}
                        >
                            {role || "client"}
                        </span>
                    )}
                    {/* SLOTUI - make previous conditional on slot appearing */}
                </div>
            </div>
        </Card>
    );
}
