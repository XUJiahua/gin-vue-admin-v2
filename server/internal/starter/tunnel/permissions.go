package tunnel

import "github.com/flipped-aurora/gin-vue-admin/server/internal/starter/access"

var Spec = permissionSpec()

func permissionSpec() access.ModuleSpec {
	spec := access.ModuleSpec{ID: "tunnel"}
	for _, resource := range []string{"sites", "agents", "applications"} {
		read := "tunnel." + resource + ".read"
		for _, verb := range []string{"read", "create", "update", "delete"} {
			key := "tunnel." + resource + "." + verb
			mode := "write"
			ranges := []string{"own", "tenant"}
			required := []string{read, key}
			if verb == "read" {
				mode = "read"
				required = []string{read}
			}
			if verb == "create" {
				ranges = []string{"own"}
			}
			if resource != "sites" {
				required = append(required, "tunnel.sites.read")
			}
			spec.Permissions = append(spec.Permissions, access.Permission{Key: key, Mode: mode, Ranges: ranges})
			spec.Actions = append(spec.Actions, access.Action{Name: resource + "." + verb, Required: required})
		}
	}
	for _, extra := range []struct{ resource, verb, mode string }{{"agents", "credential", "write"}, {"applications", "connect", "read"}, {"applications", "probe", "read"}} {
		key := "tunnel." + extra.resource + "." + extra.verb
		spec.Permissions = append(spec.Permissions, access.Permission{Key: key, Mode: extra.mode, Ranges: []string{"own", "tenant"}})
		spec.Actions = append(spec.Actions, access.Action{Name: extra.resource + "." + extra.verb, Required: []string{"tunnel." + extra.resource + ".read", "tunnel.sites.read", key}})
	}
	// Navigation summary only: this introduces no tunnel.read permission and
	// grants no connect/manage action. The compiled frontend uses its existing
	// dataReadable entry with the same sites.read dependency.
	spec.Actions = append(spec.Actions, access.Action{Name: "read", Required: []string{"tunnel.sites.read"}})
	return spec
}
func requiredKeys(resource, action string) []string {
	for _, a := range Spec.Actions {
		if a.Name == resource+"."+action {
			return append([]string(nil), a.Required...)
		}
	}
	return nil
}
