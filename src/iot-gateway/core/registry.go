package core

// Registry holds every Device type. Each devices/<name> package adds itself in init().
var Registry = map[string]Device{}

func Register(d Device) {
	Registry[d.Adapter()] = d
}
