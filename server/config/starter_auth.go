package config

// Mode controls product capabilities; the optional local switch defaults true
// and is deployment-only. Provider records and secrets are never configuration.
type StarterAuth struct {
	Mode                    string `mapstructure:"mode" json:"mode" yaml:"mode"`
	AllowLocalPasswordLogin *bool  `mapstructure:"allow-local-password-login" json:"allow-local-password-login" yaml:"allow-local-password-login"`
}

func (a StarterAuth) EffectiveMode() string {
	if a.Mode == "" {
		return "local"
	}
	return a.Mode
}
func (a StarterAuth) LocalAllowed() bool {
	return a.AllowLocalPasswordLogin == nil || *a.AllowLocalPasswordLogin
}
