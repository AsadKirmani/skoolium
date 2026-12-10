export interface AboutFormState {
  history: string;
  vision: string;
  mission: string;
  principalName: string;
  principalTitle: string;
  principalPhotoUrl: string;
  principalMessage: string;
}

export const EMPTY_ABOUT_FORM: AboutFormState = {
  history: "",
  vision: "",
  mission: "",
  principalName: "",
  principalTitle: "Principal",
  principalPhotoUrl: "",
  principalMessage: "",
};